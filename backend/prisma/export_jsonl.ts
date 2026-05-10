import { PrismaClient } from "@prisma/client";
import * as fs from "fs";

const prisma = new PrismaClient();

async function exportToJSONL() {
  console.log("📡 Đang trích xuất dữ liệu từ Supabase...");

  // Lấy toàn bộ đơn hàng kèm thông tin khách hàng và sản phẩm trong đơn
  const orders = await prisma.order.findMany({
    include: {
      customer: true, // Lấy thông tin User (gender, occupation, interests...)
      items: true, // Lấy danh sách sản phẩm trong đơn (productName, price...)
    },
  });

  const trainingData = orders.map((order) => {
    const user = order.customer;
    const items = order.items;

    // 1. Tạo phần mô tả khách hàng (System + User Context)
    const systemPrompt =
      "Bạn là trợ lý ảo bán hàng thông minh của ShopSphere. Nhiệm vụ của bạn là dựa vào hồ sơ khách hàng và lịch sử mua sắm để gợi ý sản phẩm phù hợp nhất.";

    const userProfile = `Khách hàng: ${user?.gender || "Ẩn danh"}, ${user?.occupation || "Tự do"}. Sở thích: ${user?.interests?.join(", ") || "Chung"}.`;
    const action = `Vừa mua sản phẩm: ${items.map((i) => i.productName).join(", ")}.`;

    // 2. Tạo câu trả lời mẫu (Assistant response)
    // Ở đây ta giả định AI sẽ phân tích tại sao lại gợi ý như vậy dựa trên data thật
    const recommendation = `Dựa trên sở thích ${user?.interests?.[0]} của bạn, mình gợi ý bạn nên xem thêm các phụ kiện đi kèm cho ${items[0]?.productName} để tối ưu trải nghiệm.`;

    // Định dạng theo chuẩn ChatML (phổ biến cho LLaMA-3, Phi-3)
    return {
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `${userProfile} ${action} Bạn gợi ý thêm món gì?`,
        },
        { role: "assistant", content: recommendation },
      ],
    };
  });

  // 3. Ghi ra file JSONL
  const filePath = "./train_data.jsonl";
  const jsonlContent = trainingData
    .map((data) => JSON.stringify(data))
    .join("\n");

  fs.writeFileSync(filePath, jsonlContent);

  console.log(`✅ Xuất dữ liệu thành công! File lưu tại: ${filePath}`);
  console.log(`📊 Tổng số mẫu huấn luyện: ${trainingData.length}`);
}

exportToJSONL()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
