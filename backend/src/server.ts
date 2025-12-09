import express from "express";
import cors from "cors";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import storeRoutes from "./routes/stores";
import productRoutes from "./routes/products";
import orderRoutes from "./routes/orders";

const app = express();
const prisma = new PrismaClient();
const PORT = Number(process.env.PORT || 4000);

app.use(cors()); // Phải đặt TRƯỚC tất cả routes
app.use(express.json());

// --- Store routes ---
app.use("/api/store", storeRoutes);

// --- Product routes ---
app.use("/api/products", productRoutes);

// --- Order routes ---
app.use("/api/orders", orderRoutes);

// --- Auth endpoints ---

// 🆕 API Register Merchant - PHẢI ĐẶT TRƯỚC /register thường
app.post("/api/auth/register-merchant", async (req, res) => {
  try {
    const { username, email, password, shopName } = req.body;

    console.log("📝 Register merchant request:", { email, shopName });

    // Validation
    if (!email || !password || !shopName) {
      return res.status(400).json({
        error: "Missing required fields: email, password, shopName",
      });
    }

    // Kiểm tra email đã tồn tại chưa
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: "Email already registered" });
    }

    // Tạo slug từ shopName
    const slug = shopName
      .toLowerCase()
      .replace(/ /g, "-")
      .replace(/[^\w-]+/g, "");

    // Kiểm tra slug đã tồn tại chưa
    const existingShop = await prisma.store.findUnique({ where: { slug } });
    if (existingShop) {
      return res.status(409).json({
        error: "Shop name already taken. Please choose another name.",
      });
    }

    // Hash password
    const hash = await bcrypt.hash(password, 10);

    // Tạo User + Shop
    const newUser = await prisma.user.create({
      data: {
        username: username || email.split("@")[0],
        email,
        passwordHash: hash,
        role: "MERCHANT",
        stores: {
          create: {
            name: shopName,
            slug: slug,
            description: `Welcome to ${shopName}!`,
            // logoUrl và bannerUrl có thể để null, user upload sau
          },
        },
      },
      include: { stores: true }, // Lấy lại shop vừa tạo
    });

    console.log("✅ Created merchant:", newUser.email);

    res.status(201).json({
      message: "Đăng ký thành công",
      user: {
        id: newUser.id,
        email: newUser.email,
        username: newUser.username,
        role: newUser.role,
      },
      shop: newUser.stores[0], // Shop vừa tạo
    });
  } catch (e) {
    console.error("POST /api/auth/register-merchant error:", e);
    res.status(500).json({ error: "Registration failed" });
  }
});

// API Register Customer (thường)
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

// 🔄 API Login - Cập nhật để trả về shop info
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Missing email or password" });
    }

    // QUAN TRỌNG: Include stores để lấy danh sách shop của user
    const user = await prisma.user.findUnique({
      where: { email },
      include: { stores: true }, // Lấy luôn danh sách shop
    });

    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    console.log(
      "✅ User logged in:",
      user.email,
      `(${user.stores.length} shops)`
    );

    // Trả về dữ liệu đầy đủ cho Frontend
    return res.json({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        phoneNumber: user.phoneNumber,
        address: user.address,
        role: user.role,
        createdAt: user.createdAt,
      },
      // Lấy shop đầu tiên (nếu có) để redirect
      shop: user.stores.length > 0 ? user.stores[0] : null,
      // Hoặc trả về toàn bộ danh sách shops nếu user có nhiều shop
      // shops: user.stores,
    });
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

// ===== CHỈ GIỮ 1 LẦN app.listen() =====
app.listen(PORT, () => {
  console.log(`Backend server listening on http://localhost:${PORT}`);
});
