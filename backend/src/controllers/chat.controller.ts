import { Request, Response } from "express";
import axios from "axios";
// Import prisma từ file cấu hình của bạn (sửa lại đường dẫn nếu cần)
import prisma from "../utils/prisma";

// Link Ngrok của máy Thanh
const AI_SERVER_URL = "https://carol-schnapps-showy.ngrok-free.dev/chat";

export const handleUserChat = async (req: Request, res: Response) => {
  try {
    const { userId, userMessage } = req.body;

    // 1. Kéo Profile khách hàng từ DB (Có phòng thủ UUID)
    let user = null;

    // Regex kiểm tra định dạng UUID chuẩn
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    // Chỉ gọi Database nếu userId tồn tại và đúng chuẩn UUID
    if (userId && uuidRegex.test(userId)) {
      user = await prisma.user.findUnique({ where: { id: userId } });
    }

    // Nếu user chưa có profile đầy đủ hoặc là khách lạ, set giá trị mặc định
    const profileContext = user
      ? `Khách hàng: ${user.gender || "Chưa rõ"}, Nghề nghiệp: ${user.occupation || "Chưa rõ"}, Sở thích: ${user.interests || "Chưa rõ"}.`
      : "Khách hàng vãng lai";

    // 2. Chạy RAG: (Giả lập việc gọi hàm vector search của bạn ở đây)
    // const retrievedProducts = await performVectorSearch(userMessage);
    const ragContext = `Danh sách sản phẩm liên quan từ hệ thống: ...`;

    // 3. Nhào nặn Prompt
    const systemPrompt = `Bạn là trợ lý bán hàng ảo xuất sắc của ShopSphere. 
        THÔNG TIN KHÁCH HÀNG: ${profileContext}
        KHO HÀNG LIÊN QUAN (RAG): ${ragContext}
        
        NHIỆM VỤ: 
        1. Trả lời thân thiện, xưng hô phù hợp với khách hàng.
        2. Tư vấn dựa ĐÚNG vào các sản phẩm trong Kho hàng (không bịa thông tin).
        3. Khéo léo Upsell/Cross-sell các phụ kiện liên quan đến sở thích của khách.`;

    // 4. Bắn qua máy Windows
    const aiResponse = await axios.post(AI_SERVER_URL, {
      system_prompt: systemPrompt,
      user_message: userMessage,
    });

    // 5. Trả về Frontend
    return res.status(200).json({
      reply: aiResponse.data.reply,
    });
  } catch (error) {
    console.error("Lỗi luồng AI:", error);
    return res.status(500).json({
      reply:
        "Xin lỗi, nhân viên AI đang bận chốt đơn. Quý khách vui lòng thử lại sau vài giây nhé!",
    });
  }
};
