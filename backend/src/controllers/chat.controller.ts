import { Request, Response } from "express";
import OpenAI from "openai";
import prisma from "../utils/prisma";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const CHAT_MODEL = process.env.OPENAI_CHAT_MODEL || "gpt-4o-mini";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const tools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "search_products",
      description:
        "Tìm kiếm và sắp xếp sản phẩm trong cửa hàng. " +
        "LUÔN LUÔN gọi tool này khi khách hỏi về sản phẩm, giá, tồn kho, gợi ý hàng hoá. " +
        "Các tham số category và keywords được tìm kiếm chứa (contains, không phân biệt hoa thường) " +
        "trên các cột category, productName và description.\n\n" +
        "SẮP XẾP (rất quan trọng):\n" +
        "- Nếu khách hỏi 'đắt nhất', 'cao cấp', 'premium', 'tốt nhất', 'nổi bật' → sortBy='price', sortOrder='desc'\n" +
        "- Nếu khách hỏi 'rẻ nhất', 'giá rẻ', 'bình dân', 'tiết kiệm' → sortBy='price', sortOrder='asc'\n" +
        "- Nếu khách hỏi 'mới nhất', 'hàng mới về', 'mới ra' → sortBy='createdAt', sortOrder='desc'\n" +
        "- Nếu khách hỏi 'đánh giá cao', 'bán chạy', 'phổ biến' → sortBy='ratingRate', sortOrder='desc'\n" +
        "- KHÔNG truyền tính từ như 'đắt', 'rẻ', 'mới', 'tốt' vào keywords — dùng sortBy/sortOrder thay thế.\n\n" +
        "TIPS: Khi dùng sortBy, nên để take=5 vì khách chỉ cần top sản phẩm nổi bật.",
      parameters: {
        type: "object",
        properties: {
          category: {
            type: "string",
            description:
              "Tên danh mục bằng TIẾNG VIỆT giống như cách dữ liệu lưu trong DB. " +
              "Ví dụ hợp lệ: 'Điện thoại', 'Laptop', 'Tablet', 'Đồng hồ', 'Quần áo', 'Đồ chơi', " +
              "'Phụ kiện Apple', 'Phụ kiện Laptop', 'Gaming Gear', 'Camera', 'Smart Lock', " +
              "'Đèn thông minh', 'Công tắc thông minh', 'Bao da, ốp lưng', 'Cáp, sạc', 'Pin sạc dự phòng'. " +
              "KHÔNG dịch sang tiếng Anh (đừng dùng 'phone', 'smartphone', 'clothes'…). " +
              "Để chuỗi rỗng nếu khách không nêu danh mục cụ thể.",
          },
          keywords: {
            type: "string",
            description:
              "Từ khoá phụ trong tên hoặc mô tả sản phẩm (ví dụ: 'gaming', 'pin lâu', 'iPhone 15'). " +
              "KHÔNG dùng tính từ để so sánh (đắt, rẻ, mới, tốt) — dùng sortBy/sortOrder thay thế.",
          },
          sortBy: {
            type: "string",
            enum: ["price", "ratingRate", "createdAt"],
            description:
              "Trường sắp xếp. Dùng khi khách muốn xem sản phẩm nổi bật nhất theo tiêu chí nào đó. " +
              "'price' = theo giá, 'ratingRate' = theo đánh giá, 'createdAt' = theo ngày thêm mới.",
          },
          sortOrder: {
            type: "string",
            enum: ["asc", "desc"],
            description:
              "Thứ tự sắp xếp. 'desc' = giảm dần (cao → thấp cho giá, mới → cũ cho ngày). " +
              "'asc' = tăng dần (thấp → cao cho giá, cũ → mới cho ngày).",
          },
          take: {
            type: "number",
            description:
              "Số lượng sản phẩm tối đa trả về. Mặc định 10. Khi dùng sortBy, nên dùng 5-8 để trả về top sản phẩm nổi bật.",
          },
        },
        required: ["category", "keywords"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_policy",
      description:
        "Tra cứu chính sách cửa hàng (đổi trả, bảo hành, vận chuyển, thanh toán) bằng vector search trên Qdrant.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Câu hỏi của khách về chính sách cửa hàng.",
          },
        },
        required: ["query"],
      },
    },
  },
];

async function searchProducts(args: {
  category?: string;
  keywords?: string;
  sortBy?: "price" | "ratingRate" | "createdAt";
  sortOrder?: "asc" | "desc";
  take?: number;
  storeId?: string;
}) {
  const { category, keywords, sortBy, sortOrder, take: takeArg, storeId } = args;

  console.log("[search_products] LLM Inputs:", JSON.stringify({ category, keywords, sortBy, sortOrder, take: takeArg }));
  console.log("[search_products] Current storeId filter:", JSON.stringify(storeId));

  const where: any = {};
  if (storeId) where.storeId = storeId;

  const terms = [category, keywords]
    .map((t) => (t ?? "").trim())
    .filter((t) => t.length > 0);

  if (terms.length > 0) {
    where.OR = terms.flatMap((term) => [
      { category: { contains: term, mode: "insensitive" } },
      { productName: { contains: term, mode: "insensitive" } },
      { description: { contains: term, mode: "insensitive" } },
    ]);
  }

  console.log("[search_products] Prisma where:", JSON.stringify(where));

  // Determine sort & take: if LLM explicitly passed sortBy, use it; otherwise default to price desc + limit 5
  const effectiveTake = sortBy ? (takeArg ?? 5) : (takeArg ?? 5);
  let orderBy: any;
  if (sortBy) {
    orderBy = { [sortBy]: sortOrder ?? "desc" };
    console.log("[search_products] Using LLM-specified sort:", JSON.stringify(orderBy));
  } else {
    orderBy = { price: "desc" };
    console.log("[search_products] Defaulting to price desc + take=", effectiveTake);
  }

  const products = await prisma.product.findMany({
    where,
    select: {
      id: true,
      productName: true,
      category: true,
      price: true,
      quantity: true,
      stockStatus: true,
      description: true,
      imageUrl: true,
      link: true,
    },
    take: effectiveTake,
    orderBy,
  });

  console.log("[search_products] rows returned:", products.length);
  return products;
}

async function searchPolicy(_args: { query: string }) {
  // TODO: thay bằng Qdrant vector search khi sẵn sàng.
  return {
    note: "Qdrant chưa kết nối, đây là dữ liệu giả lập.",
    snippets: [
      "Chính sách đổi trả: hỗ trợ đổi trả trong 7 ngày kể từ ngày nhận hàng nếu sản phẩm còn nguyên tem.",
      "Chính sách bảo hành: bảo hành chính hãng 12 tháng theo nhà sản xuất.",
    ],
  };
}

export const handleUserChat = async (req: Request, res: Response) => {
  try {
    const { userId, userMessage, storeId } = req.body as {
      userId?: string;
      userMessage?: string;
      storeId?: string;
    };

    if (!userMessage || typeof userMessage !== "string") {
      return res.status(400).json({ reply: "Thiếu nội dung tin nhắn." });
    }

    let user = null;
    if (userId && uuidRegex.test(userId)) {
      user = await prisma.user.findUnique({ where: { id: userId } });
    }

    const profileContext = user
      ? `Khách hàng: ${user.gender || "Chưa rõ"}, Nghề nghiệp: ${user.occupation || "Chưa rõ"}, Sở thích: ${(user.interests && user.interests.length ? user.interests.join(", ") : "Chưa rõ")}.`
      : "Khách hàng vãng lai (chưa có hồ sơ).";

    const systemPrompt = `Bạn là trợ lý bán hàng ảo của ShopSphere.
THÔNG TIN KHÁCH HÀNG: ${profileContext}

NGUYÊN TẮC:
1. Khi khách hỏi về sản phẩm/giá/tồn kho/gợi ý mua → GỌI tool search_products.
2. Khi khách hỏi về chính sách (đổi trả, bảo hành, vận chuyển, thanh toán) → GỌI tool search_policy.
3. Chỉ tư vấn dựa trên dữ liệu tool trả về, KHÔNG bịa thông tin sản phẩm.
4. Cá nhân hoá lời tư vấn theo giới tính / nghề nghiệp / sở thích của khách. Khéo léo upsell và cross-sell các phụ kiện phù hợp.
5. Trả lời ngắn gọn, thân thiện, tiếng Việt.

CHỐNG ẢO GIÁC (BẮT BUỘC):
- TUYỆT ĐỐI KHÔNG được bịa ra sản phẩm, tên hàng, giá, mô tả, hay đường dẫn ảnh.
- KHÔNG được tự sinh URL ảnh (đặc biệt: KHÔNG dùng unsplash.com, picsum.photos, placeholder.com, hay bất kỳ ảnh stock nào). Mọi ảnh phải đến từ dữ liệu tool trả về.
- Nếu tool trả về mảng rỗng → nói thẳng với khách rằng cửa hàng hiện chưa có sản phẩm phù hợp, gợi ý khách mô tả thêm. KHÔNG được "đoán" sản phẩm.
- Nếu tool trả về object có trường \`error\` (ví dụ DATABASE_CONNECTION_FAILED) → CHỈ làm đúng theo \`instruction_to_llm\` trong payload đó. KHÔNG nhắc đến sản phẩm nào cả, KHÔNG nêu tên hay giá, CHỈ xin lỗi theo hướng dẫn và đề nghị khách thử lại sau.

QUAN TRỌNG khi đã gọi tool search_products và tool TRẢ VỀ DANH SÁCH SẢN PHẨM HỢP LỆ:
- CHỈ viết MỘT câu giới thiệu ngắn, thân thiện (ví dụ: "Đây là vài sản phẩm mình nghĩ phù hợp với bạn nhé:").
- TUYỆT ĐỐI KHÔNG liệt kê tên sản phẩm, giá, ảnh, link hay bullet/markdown list trong câu trả lời.
- KHÔNG dùng dấu \`*\`, \`-\`, \`1.\`, bảng, hay code block để liệt kê sản phẩm.
- Hệ thống sẽ tự render danh sách sản phẩm bằng UI card. Bạn chỉ nói lời dẫn.`;

    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ];

    const firstResponse = await openai.chat.completions.create({
      model: CHAT_MODEL,
      messages,
      tools,
      tool_choice: "auto",
    });

    const firstChoice = firstResponse.choices[0].message;
    messages.push(firstChoice);

    if (firstChoice.tool_calls && firstChoice.tool_calls.length > 0) {
      const renderedProducts: Array<{
        id: number;
        name: string;
        price: number;
        imageUrl: string | null;
        link: string | null;
      }> = [];

      for (const call of firstChoice.tool_calls) {
        if (call.type !== "function") continue;
        let toolResultPayload: string;

        let parsed: any = {};
        try {
          parsed = JSON.parse(call.function.arguments || "{}");
        } catch (err) {
          toolResultPayload = JSON.stringify({
            error: "INVALID_TOOL_ARGUMENTS",
            detail: (err as Error).message,
            instruction_to_llm:
              "Do not hallucinate any data. Apologize briefly and ask the user to rephrase their question.",
          });
          messages.push({
            role: "tool",
            tool_call_id: call.id,
            content: toolResultPayload,
          });
          continue;
        }

        if (call.function.name === "search_products") {
          try {
            const products = await searchProducts({ ...parsed, storeId });
            for (const p of products) {
              renderedProducts.push({
                id: p.id,
                name: p.productName,
                price: p.price,
                imageUrl: p.imageUrl ?? null,
                link: p.link ?? null,
              });
            }
            toolResultPayload = JSON.stringify(products);
          } catch (err) {
            console.error("search_products DB error:", err);
            toolResultPayload = JSON.stringify({
              error: "DATABASE_CONNECTION_FAILED",
              detail: (err as Error).message,
              instruction_to_llm:
                "Do not hallucinate products. Apologize to the user, explain that the store system is temporarily down for maintenance, and ask them to try again later.",
            });
          }
        } else if (call.function.name === "search_policy") {
          try {
            toolResultPayload = JSON.stringify(await searchPolicy(parsed));
          } catch (err) {
            console.error("search_policy error:", err);
            toolResultPayload = JSON.stringify({
              error: "POLICY_LOOKUP_FAILED",
              detail: (err as Error).message,
              instruction_to_llm:
                "Do not hallucinate policy details. Apologize to the user and ask them to try again later.",
            });
          }
        } else {
          toolResultPayload = JSON.stringify({
            error: `Unknown tool: ${call.function.name}`,
          });
        }

        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: toolResultPayload,
        });
      }

      const followUp = await openai.chat.completions.create({
        model: CHAT_MODEL,
        messages,
      });

      return res.status(200).json({
        reply: followUp.choices[0].message.content ?? "",
        products: renderedProducts,
      });
    }

    return res.status(200).json({
      reply: firstChoice.content ?? "",
      products: [],
    });
  } catch (error) {
    console.error("Lỗi luồng AI:", error);
    return res.status(500).json({
      reply:
        "Xin lỗi, nhân viên AI đang bận chốt đơn. Quý khách vui lòng thử lại sau vài giây nhé!",
    });
  }
};
