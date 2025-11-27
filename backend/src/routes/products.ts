import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const router = Router();
const prisma = new PrismaClient();

// ... imports

router.get("/products", async (req, res) => {
  try {
    const { page = "1", limit = "10", type, brand, search } = req.query;

    console.log("👉 [DEBUG] Search Param Received:", search); // Log 1: Kiểm tra nhận được search không

    const pageNum = Math.max(1, parseInt(page as string));
    const limitNum = Math.max(1, parseInt(limit as string));
    const skip = (pageNum - 1) * limitNum;

    // Khởi tạo biến where rỗng
    let where: any = {};
    const andConditions: any[] = [];

    // --- 1. XỬ LÝ SEARCH (Ưu tiên sửa phần này) ---
    if (search) {
      const searchTerm = String(search).trim(); // Ép kiểu string để chắc chắn
      if (searchTerm.length > 0) {
        console.log("👉 [DEBUG] Processing Search Term:", searchTerm);

        // Đẩy điều kiện OR vào mảng AND
        andConditions.push({
          OR: [
            // CHÚ Ý: Đảm bảo tên trường khớp chính xác 100% với schema.prisma
            // Tôi dùng các trường phổ biến nhất, bạn có thể comment bớt nếu lỗi
            { name: { contains: searchTerm, mode: "insensitive" } },
            { productName: { contains: searchTerm, mode: "insensitive" } },
            { brand: { contains: searchTerm, mode: "insensitive" } },
            { description: { contains: searchTerm, mode: "insensitive" } },
            // { category: { contains: searchTerm, mode: "insensitive" } }, // Bỏ comment nếu muốn tìm theo category
          ],
        });
      }
    }

    // --- 2. XỬ LÝ FILTER KHÁC ---
    if (type && String(type).trim()) {
      // Chỉ search cột productType hoặc category (vì Schema bạn không có cột 'type')
      andConditions.push({
        OR: [
          { productType: { equals: String(type), mode: "insensitive" } },
          { category: { equals: String(type), mode: "insensitive" } },
        ],
      });
    }

    if (brand && String(brand).trim()) {
      andConditions.push({
        brand: { equals: String(brand), mode: "insensitive" },
      });
    }

    // --- 3. GỘP ĐIỀU KIỆN ---
    if (andConditions.length > 0) {
      where = { AND: andConditions };
    }

    // Log 2: Xem câu lệnh cuối cùng Prisma nhận là gì.
    // Nếu search "samsung", nó KHÔNG ĐƯỢC là {}
    console.log(
      "👉 [DEBUG] FINAL PRISMA WHERE:",
      JSON.stringify(where, null, 2)
    );

    // Query Database
    const total = await prisma.product.count({ where });
    const products = await prisma.product.findMany({
      where,
      skip,
      take: limitNum,
      orderBy: { id: "asc" },
    });

    // Mapping dữ liệu cho Frontend
    const mappedProducts = products.map((p) => ({
      ...p,
      // Map để đảm bảo frontend luôn có dữ liệu hiển thị
      id: p.id,
      productName: p.productName || p.name || "No Name",
      productType: p.productType || p.category || "Uncategorized",
      imageUrl: p.imageUrl || p.image || "https://placehold.co/400",
      price: Number(p.price || 0),
      oldPrice: Number(p.oldPrice || 0),
      color: Array.isArray(p.color) ? p.color : [],
      // Logic tính trạng thái
      state: (p.quantity ?? 0) > 0 ? "available" : "sold",
    }));

    res.json({
      products: mappedProducts,
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (error: any) {
    console.error("❌ API ERROR:", error);
    res
      .status(500)
      .json({ error: "Internal Server Error", details: error.message });
  }
});

// ... export

export default router;
