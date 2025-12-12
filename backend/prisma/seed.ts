import { PrismaClient } from "@prisma/client";
import * as fs from "fs";
import * as path from "path";

const prisma = new PrismaClient();

// Cấu hình đường dẫn data
const DATA_DIR =
  process.env.SEED_DATA_DIR || path.resolve(__dirname, "../../DACN/src/Data");
const DATA_FILES = (
  process.env.SEED_PRODUCTS_PATH
    ? process.env.SEED_PRODUCTS_PATH.split(path.delimiter)
    : [
      path.join(DATA_DIR, "cellphones_accessories2.json"),
      path.join(DATA_DIR, "cellphones_laptops2.json"),
      path.join(DATA_DIR, "cellphones_phones2.json"),
    ]
).map((p) => path.resolve(p));

const FORCE_CLEAN =
  process.env.SEED_FORCE_CLEAN === "true" || process.argv.includes("--clean");
const DRY_RUN =
  process.env.SEED_DRY === "true" || process.argv.includes("--dry");

type RawProduct = any;

// Hàm xử lý data helper
function normalizeColor(c: any): string[] {
  if (!c) return [];
  if (Array.isArray(c)) return c.map(String);
  return [String(c)];
}

function toNumber(v: any, fallback = 0) {
  if (typeof v === "number") return v;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function buildTypedAndMeta(p: RawProduct) {
  const typed: any = {};
  // Map các trường dữ liệu từ JSON sang Schema
  typed.sku = p.id != null ? String(p.id) : undefined;
  typed.productName = p.productName ?? p.name ?? "";
  typed.productType = p.productType ?? p.type ?? "";
  typed.category = p.category ?? p.productType ?? "";
  typed.brand = p.brand ?? "";
  typed.price = toNumber(p.price, 0);
  typed.oldPrice = p.oldPrice != null ? toNumber(p.oldPrice, undefined) : null;
  typed.quantity = Math.max(0, Math.floor(toNumber(p.quantity, 0)));
  typed.imageUrl = p.imageUrl ?? p.image ?? null;
  typed.imageUrls = p.imageUrls ?? null;
  typed.versions = p.versions ?? null;
  typed.state = p.state ?? null;
  typed.order = p.order != null ? Math.floor(toNumber(p.order, 0)) : null;
  typed.link = p.link ?? null;
  typed.description = p.description ?? null;
  typed.discount = p.discount ?? null;
  typed.color = normalizeColor(p.color);
  typed.ratingRate = p.rating?.rate != null ? Number(p.rating.rate) : null;
  typed.ratingCount = p.rating?.count != null ? Number(p.rating.count) : null;

  // Tách metadata
  const meta: any = { ...p };
  const keysToRemove = [
    "id",
    "productName",
    "name",
    "productType",
    "type",
    "category",
    "brand",
    "price",
    "oldPrice",
    "quantity",
    "image",
    "imageUrl",
    "imageUrls",
    "versions",
    "size",
    "sizes",
    "state",
    "order",
    "link",
    "description",
    "discount",
    "color",
    "rating",
  ];
  for (const k of keysToRemove) delete meta[k];
  if (p._sourceFile) meta._sourceFile = p._sourceFile;

  return { typed, meta };
}

async function main() {
  // 1. Kiểm tra file data
  const missing = DATA_FILES.filter((f) => !fs.existsSync(f));
  if (missing.length) {
    console.error("Missing data files:", missing);
    process.exit(1);
  }

  // 2. Load tất cả file JSON vào ram
  let rawProducts: RawProduct[] = [];
  for (const f of DATA_FILES) {
    const raw = fs.readFileSync(f, "utf-8");
    try {
      const arr = JSON.parse(raw) as RawProduct[];
      arr.forEach((x) => (x._sourceFile = path.basename(f)));
      rawProducts = rawProducts.concat(arr);
    } catch (e) {
      console.error(`Failed to parse ${f}:`, e);
      process.exit(1);
    }
  }
  console.log(
    `Loaded ${rawProducts.length} products from ${DATA_FILES.length} files`
  );

  // ============================================================
  // 3. QUAN TRỌNG: TẠO USER & STORE MẶC ĐỊNH CHO SAAS
  // ============================================================

  // Xóa sạch dữ liệu cũ nếu có cờ force clean
  if (FORCE_CLEAN && !DRY_RUN) {
    console.log("Cleaning database...");
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.product.deleteMany();
    await prisma.store.deleteMany();
    await prisma.user.deleteMany();
  }

  if (DRY_RUN) {
    console.log("DRY RUN mode. Skipping DB writes.");
    return;
  }

  console.log("--- Seeding Default Owner & Store ---");

  // Tạo (hoặc lấy) User chủ shop mặc định
  const defaultOwner = await prisma.user.upsert({
    where: { email: "admin@bkstore.com" },
    update: {},
    create: {
      email: "admin@bkstore.com",
      passwordHash: "123456", // Lưu ý: Trong thực tế nên hash password này
      username: "Admin BK",
      role: "MERCHANT",
    },
  });

  // Tạo (hoặc lấy) Cửa hàng mặc định (BK Smart Home)
  const defaultStore = await prisma.store.upsert({
    where: { slug: "bk-smart-home" },
    update: {},
    create: {
      name: "BK Smart Home",
      slug: "bk-smart-home",
      logoUrl: "https://your-logo-url.com/bk-logo.png", // Thay bằng link logo thật nếu có
      description: "Cửa hàng thiết bị thông minh chính hãng",
      ownerId: defaultOwner.id,
    },
  });

  console.log(`Using Store: ${defaultStore.name} (ID: ${defaultStore.id})`);

  // ============================================================
  // 4. SEED PRODUCTS VỚI STORE_ID
  // ============================================================

  let created = 0;
  let updated = 0;

  for (let i = 0; i < rawProducts.length; i++) {
    const rawP = rawProducts[i];
    const { typed, meta } = buildTypedAndMeta(rawP);

    const dataForDb: any = {
      ...typed,
      meta,
      storeId: defaultStore.id, // <--- BẮT BUỘC: Gán sản phẩm vào shop mặc định
    };

    // Logic check trùng sản phẩm
    const matchPredicate = dataForDb.sku
      ? { sku: dataForDb.sku, storeId: defaultStore.id } // Check sku trong cùng 1 shop
      : null; // Nếu không có sku thì thôi, cứ tạo mới cho an toàn hoặc check name

    if (matchPredicate) {
      // Find existing product ONLY in this store
      const existing = await prisma.product.findFirst({
        where: matchPredicate,
      });

      if (existing) {
        await prisma.product.update({
          where: { id: existing.id },
          data: dataForDb,
        });
        updated++;
        if (i % 50 === 0) process.stdout.write("."); // Progress bar
        continue;
      }
    }

    await prisma.product.create({ data: dataForDb });
    created++;
    if (i % 50 === 0) process.stdout.write("+"); // Progress bar
  }

  console.log(`\nSeeding finished. Created: ${created}, Updated: ${updated}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
//  npx ts-node src/server.ts
//  python -m uvicorn api:app --reload --host 127.0.0.1 --port 8000 