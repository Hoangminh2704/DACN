import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const router = Router();
const prisma = new PrismaClient();

// GET / - Lấy sản phẩm với filters
router.get("/", async (req, res) => {
  try {
    let { storeId, search, type, brand, page, limit } = req.query;

    // --- FIX LỖI TRÙNG STOREID ---
    // Nếu Frontend lỡ gửi lên 2 cái (dạng mảng), ta chỉ lấy cái đầu tiên
    if (Array.isArray(storeId)) {
      storeId = storeId[0] as string;
    }
    // -----------------------------

    console.log("🔍 API /products params:", { storeId, search, type, brand });
    console.log("🔍 Debug - Final storeId used:", storeId);

    // Validation: storeId bắt buộc
    if (!storeId) {
      return res.status(400).json({
        error: "Missing storeId. Bạn phải gửi kèm ?storeId=... trên URL",
      });
    }

    // Build where clause
    const andConditions: any[] = [
      { storeId: String(storeId) }, // Lúc này nó chắc chắn là chuỗi đơn
    ];

    // Search filter
    if (search && String(search).trim()) {
      const searchTerm = String(search).trim();
      andConditions.push({
        OR: [
          { productName: { contains: searchTerm, mode: "insensitive" } },
          { brand: { contains: searchTerm, mode: "insensitive" } },
          { description: { contains: searchTerm, mode: "insensitive" } },
          { category: { contains: searchTerm, mode: "insensitive" } },
        ],
      });
    }

    // Type/Category filter
    if (type && String(type).trim()) {
      andConditions.push({
        OR: [
          { productType: { equals: String(type), mode: "insensitive" } },
          { category: { equals: String(type), mode: "insensitive" } },
        ],
      });
    }

    // Brand filter
    if (brand && String(brand).trim()) {
      andConditions.push({
        brand: { equals: String(brand), mode: "insensitive" },
      });
    }

    const where = andConditions.length > 0 ? { AND: andConditions } : {};

    console.log("📋 Prisma WHERE:", JSON.stringify(where, null, 2));

    // Fetch products
    const products = await prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    console.log(`✅ Found ${products.length} products for storeId: ${storeId}`);
    res.json(products);
  } catch (error) {
    console.error("❌ Error fetching products:", error);
    console.error("Error details:", {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// POST / - Tạo sản phẩm mới
router.post("/", async (req, res) => {
  try {
    const {
      storeId,
      name,
      price,
      quantity,
      category,
      description,
      imageUrl,
      brand,
      sku,
      oldPrice,
      discount,
      productType,
    } = req.body;

    console.log("📝 Creating new product:", { storeId, name, price });

    // Validation
    if (!storeId) {
      return res.status(400).json({ error: "Missing storeId" });
    }

    if (!name || name.trim() === "") {
      return res.status(400).json({ error: "Product name is required" });
    }

    if (!price || Number(price) <= 0) {
      return res.status(400).json({ error: "Valid price is required" });
    }

    // Kiểm tra store có tồn tại không
    const storeExists = await prisma.store.findUnique({
      where: { id: String(storeId) },
    });

    if (!storeExists) {
      return res.status(404).json({ error: "Store not found" });
    }

    // Tạo sản phẩm mới
    const newProduct = await prisma.product.create({
      data: {
        storeId: String(storeId),
        productName: name,
        sku: sku || `SKU-${Date.now()}`,
        category: category || "Uncategorized",
        productType: productType || category || "",
        brand: brand || "",
        price: Number(price),
        oldPrice: oldPrice ? Number(oldPrice) : null,
        quantity: Number(quantity) || 0,
        description: description || "",
        discount: discount || null,
        imageUrl: imageUrl || "https://via.placeholder.com/300",
        stockStatus: Number(quantity) > 0 ? "IN_STOCK" : "OUT_OF_STOCK",
        state: Number(quantity) > 0 ? "available" : "sold",
      },
    });

    console.log("✅ Product created:", newProduct.id);
    res.status(201).json(newProduct);
  } catch (e) {
    console.error("❌ POST /products error:", e);
    res.status(500).json({ error: "Failed to create product" });
  }
});

// PUT /:id - Cập nhật sản phẩm
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      price,
      quantity,
      category,
      description,
      imageUrl,
      brand,
      sku,
      oldPrice,
      discount,
      productType,
    } = req.body;

    console.log("📝 Updating product:", id);

    const updatedProduct = await prisma.product.update({
      where: { id: Number(id) },
      data: {
        ...(name && { productName: name }),
        ...(sku && { sku }),
        ...(category && { category }),
        ...(productType && { productType }),
        ...(brand && { brand }),
        ...(price && { price: Number(price) }),
        ...(oldPrice !== undefined && {
          oldPrice: oldPrice ? Number(oldPrice) : null,
        }),
        ...(quantity !== undefined && {
          quantity: Number(quantity),
          stockStatus: Number(quantity) > 0 ? "IN_STOCK" : "OUT_OF_STOCK",
          state: Number(quantity) > 0 ? "available" : "sold",
        }),
        ...(description !== undefined && { description }),
        ...(discount !== undefined && { discount }),
        ...(imageUrl && { imageUrl }),
      },
    });

    console.log("✅ Product updated:", updatedProduct.id);
    res.json(updatedProduct);
  } catch (e) {
    console.error("❌ PUT /products/:id error:", e);
    res.status(500).json({ error: "Failed to update product" });
  }
});

// DELETE /:id - Xóa sản phẩm
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    console.log("🗑️ Deleting product:", id);

    await prisma.product.delete({
      where: { id: Number(id) },
    });

    console.log("✅ Product deleted:", id);
    res.json({ message: "Product deleted successfully" });
  } catch (e) {
    console.error("❌ DELETE /products/:id error:", e);
    res.status(500).json({ error: "Failed to delete product" });
  }
});

// POST /sync - Sync stockStatus
router.post("/sync", async (_req, res) => {
  try {
    const products = await prisma.product.findMany();
    const updates: Promise<any>[] = [];

    for (const p of products) {
      const required = (p.quantity ?? 0) <= 0 ? "OUT_OF_STOCK" : "IN_STOCK";
      if (String(p.stockStatus) !== required) {
        updates.push(
          prisma.product.update({
            where: { id: p.id },
            data: { stockStatus: required as any },
          })
        );
      }
    }

    if (updates.length > 0) {
      await Promise.all(updates);
    }

    const refreshed = await prisma.product.findMany();
    res.json({ updated: updates.length, total: refreshed.length });
  } catch (e) {
    console.error("POST /sync error:", e);
    res.status(500).json({ error: "Failed to sync product stockStatus" });
  }
});

// GET /by-ids - Lấy sản phẩm theo danh sách IDs
router.get("/by-ids", async (req, res) => {
  try {
    const idsParam = req.query.ids as string;

    if (!idsParam) {
      return res.json([]);
    }

    const ids = idsParam
      .split(",")
      .map((id) => parseInt(id.trim()))
      .filter((id) => !isNaN(id));

    if (ids.length === 0) {
      return res.json([]);
    }

    const products = await prisma.product.findMany({
      where: { id: { in: ids } },
    });

    const orderedProducts = ids
      .map((id) => products.find((p) => p.id === id))
      .filter(Boolean);

    return res.json(orderedProducts);
  } catch (e) {
    console.error("GET /by-ids error:", e);
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

export default router;
