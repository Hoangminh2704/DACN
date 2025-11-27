import express from "express";
import cors from "cors";
import { PrismaClient } from "@prisma/client";

const app = express();
const prisma = new PrismaClient();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// API PRODUCTS WITH SEARCH
app.get("/api/products", async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.max(0, Number(req.query.limit ?? 0));
    const search = req.query.search as string | undefined;
    const type = req.query.type as string | undefined;
    const brand = req.query.brand as string | undefined;

    console.log("=== API Request ===");
    console.log("Search:", search);
    console.log("Type:", type);
    console.log("Brand:", brand);
    console.log("Page:", page, "Limit:", limit);

    // Build WHERE clause
    const andConditions: any[] = [];

    // Search filter
    if (search && search.trim()) {
      const searchTerm = search.trim();
      console.log("Processing search term:", searchTerm);

      andConditions.push({
        OR: [
          { name: { contains: searchTerm, mode: "insensitive" } },
          { productName: { contains: searchTerm, mode: "insensitive" } },
          { description: { contains: searchTerm, mode: "insensitive" } },
          { brand: { contains: searchTerm, mode: "insensitive" } },
          { category: { contains: searchTerm, mode: "insensitive" } },
          { productType: { contains: searchTerm, mode: "insensitive" } },
        ],
      });
    }

    // Type filter
    if (type && type.trim()) {
      andConditions.push({
        OR: [{ productType: type.trim() }, { category: type.trim() }],
      });
    }

    // Brand filter
    if (brand && brand.trim()) {
      andConditions.push({ brand: brand.trim() });
    }

    // Apply conditions
    const where = andConditions.length > 0 ? { AND: andConditions } : {};

    console.log("WHERE clause:", JSON.stringify(where, null, 2));

    // Get total count
    const total = await prisma.product.count({ where });
    console.log(`Found ${total} products matching criteria`);

    if (limit > 0) {
      const skip = (page - 1) * limit;
      const products = await prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: "asc" },
      });

      const mapped = products.map((p) => ({
        id: p.id,
        name: p.name ?? p.productName ?? "",
        sku: p.sku ?? "",
        category: p.category ?? "",
        price: Number(p.price ?? 0),
        stockStatus: p.stockStatus as unknown as string,
        image: p.image ?? p.imageUrl ?? "",
        productName: p.productName ?? "",
        productType: p.productType ?? "",
        imageUrl: p.imageUrl ?? "",
        oldPrice: p.oldPrice ?? 0,
        state: p.state ?? "",
        discount: p.discount ?? null,
        description: p.description ?? "",
        brand: p.brand ?? "",
        color: Array.isArray(p.color)
          ? p.color
          : p.color
            ? [String(p.color)]
            : [],
        quantity: Number(p.quantity ?? 0),
      }));

      console.log(`Returning ${mapped.length} products`);

      res.setHeader("x-total-count", String(total));
      return res.json({ products: mapped, total });
    }

    // Fallback: return all matching products
    const products = await prisma.product.findMany({
      where,
      orderBy: { id: "asc" },
    });

    const mapped = products.map((p) => ({
      id: p.id,
      name: p.name ?? p.productName ?? "",
      sku: p.sku ?? "",
      category: p.category ?? "",
      price: Number(p.price ?? 0),
      stockStatus: p.stockStatus as unknown as string,
      image: p.image ?? p.imageUrl ?? "",
      productName: p.productName ?? "",
      productType: p.productType ?? "",
      imageUrl: p.imageUrl ?? "",
      oldPrice: p.oldPrice ?? 0,
      state: p.state ?? "",
      discount: p.discount ?? null,
      description: p.description ?? "",
      brand: p.brand ?? "",
      color: Array.isArray(p.color)
        ? p.color
        : p.color
          ? [String(p.color)]
          : [],
      quantity: Number(p.quantity ?? 0),
    }));

    console.log(`Returning ${mapped.length} products`);

    return res.json(mapped);
  } catch (e) {
    console.error("GET /api/products error:", e);
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

// POST /api/products/sync - recompute stockStatus from quantity and persist changes
app.post("/api/products/sync", async (_req, res) => {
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
    const mapped = refreshed.map((p) => ({
      id: p.id,
      name: p.name ?? p.productName ?? "",
      sku: p.sku ?? "",
      category: p.category ?? "",
      price: Number(p.price ?? 0),
      stockStatus: p.stockStatus as unknown as string,
      image: p.image ?? p.imageUrl ?? "",
      productName: p.productName ?? "",
      productType: p.productType ?? "",
      imageUrl: p.imageUrl ?? "",
      oldPrice: p.oldPrice ?? 0,
      state: p.state ?? "",
      discount: p.discount ?? null,
      description: p.description ?? "",
      brand: p.brand ?? "",
      color: Array.isArray(p.color)
        ? p.color
        : p.color
          ? [String(p.color)]
          : [],
      quantity: Number(p.quantity ?? 0),
    }));

    res.json({ updated: updates.length, products: mapped });
  } catch (e) {
    console.error("POST /api/products/sync error:", e);
    res.status(500).json({ error: "Failed to sync product stockStatus" });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server listening on http://localhost:${PORT}`);
});
