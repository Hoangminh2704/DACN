import express from "express";
import cors from "cors";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs"; // Thay đổi từ "bcrypt" sang "bcryptjs"

const app = express();
const prisma = new PrismaClient();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json());

// --- Auth endpoints (register / login / migrate local users) ---
app.post("/api/auth/register", async (req, res) => {
  try {
    const { username, email, password, phoneNumber, address } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: "Missing email or password" });

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing)
      return res.status(409).json({ error: "Email already registered" });

    const hash = await bcrypt.hash(password, 10);
    const created = await prisma.user.create({
      data: { username, email, passwordHash: hash, phoneNumber, address },
    });

    const out = {
      id: created.id,
      username: created.username,
      email: created.email,
      phoneNumber: created.phoneNumber,
      address: created.address,
      createdAt: created.createdAt,
    };
    return res.status(201).json({ user: out });
  } catch (e) {
    console.error("POST /api/auth/register error:", e);
    return res.status(500).json({ error: "Registration failed" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: "Missing email or password" });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });

    const out = {
      id: user.id,
      username: user.username,
      email: user.email,
      phoneNumber: user.phoneNumber,
      address: user.address,
      createdAt: user.createdAt,
    };
    return res.json({ user: out });
  } catch (e) {
    console.error("POST /api/auth/login error:", e);
    return res.status(500).json({ error: "Login failed" });
  }
});

// Migrate local users: accepts { users: [{ email, password, phoneNumber, address }] }
app.post("/api/auth/migrate", async (req, res) => {
  try {
    const payload = req.body;
    if (!payload || !Array.isArray(payload.users))
      return res.status(400).json({ error: "Invalid payload" });

    const results: any[] = [];
    for (const u of payload.users) {
      if (!u.email || !u.password) {
        results.push({
          email: u.email,
          ok: false,
          reason: "missing email or password",
        });
        continue;
      }

      const existing = await prisma.user.findUnique({
        where: { email: u.email },
      });
      if (existing) {
        results.push({ email: u.email, ok: false, reason: "already exists" });
        continue;
      }

      const hash = await bcrypt.hash(u.password, 10);
      const created = await prisma.user.create({
        data: {
          username: u.username,
          email: u.email,
          passwordHash: hash,
          phoneNumber: u.phoneNumber,
          address: u.address,
        },
      });
      results.push({
        email: created.email,
        username: created.username,
        ok: true,
        id: created.id,
      });
    }

    return res.json({ migrated: results.length, results });
  } catch (e) {
    console.error("POST /api/auth/migrate error:", e);
    return res.status(500).json({ error: "Migration failed" });
  }
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// API PRODUCTS WITH SEARCH AND RELEVANCE SCORING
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

    const andConditions: any[] = [];

    // Search filter
    if (search && search.trim()) {
      const searchTerm = search.trim().toLowerCase();
      console.log("Processing search term:", searchTerm);

      andConditions.push({
        OR: [
          { productName: { equals: searchTerm, mode: "insensitive" } },
          { productName: { startsWith: searchTerm, mode: "insensitive" } },
          { productName: { contains: searchTerm, mode: "insensitive" } },
          { brand: { equals: searchTerm, mode: "insensitive" } },
          { brand: { contains: searchTerm, mode: "insensitive" } },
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

    const where = andConditions.length > 0 ? { AND: andConditions } : {};

    console.log("WHERE clause:", JSON.stringify(where, null, 2));

    // ===== LUÔN LẤY TẤT CẢ (KHÔNG GIỚI HẠN) =====
    const products = await prisma.product.findMany({
      where,
      orderBy: { id: "asc" },
    });

    console.log(`Found ${products.length} products matching criteria`);

    // ===== RELEVANCE SCORING CẢI TIẾN =====
    const searchTerm = search?.trim().toLowerCase() || "";

    // Danh sách từ khóa phụ kiện (accessories)
    const accessoryKeywords = [
      "sạc",
      "charger",
      "củ sạc",
      "cáp",
      "cable",
      "ốp",
      "case",
      "bao da",
      "tai nghe",
      "earphone",
      "headphone",
      "chuột",
      "mouse",
      "bàn phím",
      "keyboard",
      "dán",
      "kính cường lực",
      "pin dự phòng",
      "powerbank",
      "adapter",
      "đế sạc",
      "giá đỡ",
      "miếng dán",
    ];

    const mappedWithScore = products.map((p) => {
      let score = 0;
      const productName = (p.productName || "").toLowerCase();
      const brand = (p.brand || "").toLowerCase();
      const category = (p.category || "").toLowerCase();

      if (searchTerm) {
        // === BƯỚC 1: EXACT MATCH ===
        if (productName === searchTerm) score += 1000;
        else if (productName.startsWith(searchTerm)) score += 500;
        else if (productName.includes(searchTerm)) score += 300;

        if (brand === searchTerm) score += 400;
        else if (brand.includes(searchTerm)) score += 200;

        // === BƯỚC 2: MULTI-WORD BONUS ===
        const searchWords = searchTerm.split(/\s+/);
        if (searchWords.length > 1) {
          const matchedWords = searchWords.filter(
            (word) => productName.includes(word) || brand.includes(word)
          );
          score += matchedWords.length * 150;
        }

        // === BƯỚC 3: PENALTY CHO PHỤ KIỆN (accessories) ===
        // Nếu productName hoặc category chứa từ khóa phụ kiện → trừ điểm
        const isAccessory = accessoryKeywords.some(
          (keyword) =>
            productName.includes(keyword) || category.includes(keyword)
        );

        if (isAccessory) {
          score = Math.floor(score * 0.5); // Giảm 50% điểm cho phụ kiện
        }

        // === BƯỚC 4: BONUS CHO SẢN PHẨM CHÍNH ===
        // Nếu search "samsung" và productName chứa "Galaxy", "Note", "S2X", "A5X" → bonus
        if (searchTerm === "samsung") {
          const mainProductKeywords = [
            "galaxy",
            "note",
            /s\d{2}/,
            /a\d{2}/,
            /z flip/,
            /z fold/,
          ];
          const isMainProduct = mainProductKeywords.some((keyword) => {
            if (typeof keyword === "string") {
              return productName.includes(keyword);
            } else {
              return keyword.test(productName);
            }
          });

          if (isMainProduct) {
            score += 500; // Bonus lớn cho sản phẩm chính
          }
        }
      } else {
        score = 1000;
      }

      return { ...p, relevanceScore: score };
    });

    const filteredProducts = mappedWithScore.filter(
      (p) => p.relevanceScore > 0
    );
    const sortedProducts = filteredProducts.sort(
      (a, b) => b.relevanceScore - a.relevanceScore
    );

    // Apply pagination if limit is specified
    let paginatedProducts = sortedProducts;
    if (limit > 0) {
      const skip = (page - 1) * limit;
      paginatedProducts = sortedProducts.slice(skip, skip + limit);
    }

    const mapped = paginatedProducts.map((p) => ({
      id: p.id,
      sku: p.sku ?? "",
      category: p.category ?? "",
      price: Number(p.price ?? 0),
      stockStatus: p.stockStatus as unknown as string,
      productName: p.productName ?? "",
      productType: p.productType ?? "",
      imageUrl: p.imageUrl ?? "",
      imageUrls: p.imageUrls ?? null,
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
      relevanceScore: p.relevanceScore,
    }));

    console.log(`Returning ${mapped.length} products (page ${page})`);
    return res.json(mapped);
  } catch (e) {
    console.error("GET /api/products error:", e);
    return res.status(500).json({ error: "Failed to fetch products" });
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
      sku: p.sku ?? "",
      category: p.category ?? "",
      price: Number(p.price ?? 0),
      stockStatus: p.stockStatus as unknown as string,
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

// GET /api/products/by-ids - Lấy sản phẩm theo danh sách IDs
app.get("/api/products/by-ids", async (req, res) => {
  try {
    const idsParam = req.query.ids as string;

    console.log("=== GET /api/products/by-ids ===");
    console.log("IDs param:", idsParam);

    if (!idsParam) {
      console.log("No IDs provided, returning empty array");
      return res.json([]);
    }

    const ids = idsParam
      .split(",")
      .map((id) => parseInt(id.trim()))
      .filter((id) => !isNaN(id));

    console.log("Parsed IDs:", ids);

    if (ids.length === 0) {
      console.log("No valid IDs, returning empty array");
      return res.json([]);
    }

    const products = await prisma.product.findMany({
      where: {
        id: { in: ids },
      },
    });

    console.log(`Found ${products.length} products`);

    const mapped = products.map((p) => ({
      id: p.id,
      sku: p.sku ?? "",
      category: p.category ?? "",
      price: Number(p.price ?? 0),
      stockStatus: p.stockStatus as unknown as string,
      productName: p.productName ?? "",
      productType: p.productType ?? "",
      imageUrl: p.imageUrl ?? "",
      imageUrls: p.imageUrls ?? null,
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

    // Sắp xếp theo thứ tự của IDs (giữ thứ tự relevance từ semantic search)
    const orderedProducts = ids
      .map((id) => mapped.find((p) => p.id === id))
      .filter(Boolean);

    console.log(`Returning ${orderedProducts.length} ordered products`);

    return res.json(orderedProducts);
  } catch (e) {
    console.error("GET /api/products/by-ids error:", e);
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server listening on http://localhost:${PORT}`);
});
