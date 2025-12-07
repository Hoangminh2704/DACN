// backend/src/routes/orders.ts
import express from "express";
import { PrismaClient } from "@prisma/client";

const router = express.Router();
const prisma = new PrismaClient();

// Hàm tạo mã đơn hàng ngẫu nhiên (VD: #ORD-171542...)
const generateOrderId = () => {
  return `ORD-${Date.now()}`;
};

// POST /api/orders - Tạo đơn hàng mới
router.post("/", async (req, res) => {
  try {
    // 1. Nhận dữ liệu từ Frontend gửi lên
    const {
      customerName,
      customerPhone,
      customerEmail,
      address,
      items, // Mảng sản phẩm: [{ id, quantity, price, name, color... }]
      total,
      storeId, // <--- BẮT BUỘC PHẢI CÓ
    } = req.body;

    // 2. Validate cơ bản
    if (!storeId) {
      return res
        .status(400)
        .json({ error: "Thiếu storeId. Không thể tạo đơn." });
    }
    if (!items || items.length === 0) {
      return res.status(400).json({ error: "Giỏ hàng trống." });
    }

    console.log(`📦 Đang tạo đơn hàng cho Shop ID: ${storeId}`);

    // 3. Thực hiện Transaction (Tạo Order + Tạo OrderItem cùng lúc)
    const result = await prisma.$transaction(async (tx) => {
      // A. Tạo Record Order
      const newOrder = await tx.order.create({
        data: {
          id: generateOrderId(),
          customerName,
          customerPhone,
          customerEmail: customerEmail || "",
          total: Number(total),
          status: "PENDING", // Trạng thái mặc định: Chờ xử lý
          storeId: storeId, // Gắn đơn vào Shop

          // B. Tạo luôn các OrderItem đi kèm
          items: {
            create: items.map((item: any) => ({
              productId: item.id ? Number(item.id) : null,
              productName: item.productName || item.name, // Frontend có thể gửi field khác nhau
              price: Number(item.price),
              quantity: Number(item.quantity),
              selectedColor: item.color || "",
              selectedSize: item.size || "",
            })),
          },
        },
        include: {
          items: true, // Trả về luôn thông tin items sau khi tạo
        },
      });

      // C. (Tùy chọn) Trừ tồn kho sản phẩm
      // Nếu bạn muốn làm kỹ thì bỏ comment đoạn này

      for (const item of items) {
        await tx.product.update({
          where: { id: Number(item.id) },
          data: { quantity: { decrement: Number(item.quantity) } },
        });
      }

      return newOrder;
    });

    console.log("✅ Tạo đơn thành công:", result.id);
    res.status(201).json(result);
  } catch (error) {
    console.error("❌ Lỗi tạo đơn hàng:", error);
    res.status(500).json({ error: "Lỗi hệ thống khi tạo đơn hàng" });
  }
});

export default router;
