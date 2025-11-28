"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function (o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function () { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function (o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function (o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function (o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function (o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const prisma = new client_1.PrismaClient();
const DATA_DIR = process.env.SEED_DATA_DIR || path.resolve(__dirname, "../../DACN/src/Data");
const DATA_FILES = (process.env.SEED_PRODUCTS_PATH
    ? process.env.SEED_PRODUCTS_PATH.split(path.delimiter)
    : [
        path.join(DATA_DIR, "cellphones_accessories2.json"),
        path.join(DATA_DIR, "cellphones_laptops2.json"),
        path.join(DATA_DIR, "cellphones_phones2.json"),
    ]).map((p) => path.resolve(p));
const FORCE_CLEAN = process.env.SEED_FORCE_CLEAN === "true" || process.argv.includes("--clean");
const DRY_RUN = process.env.SEED_DRY === "true" || process.argv.includes("--dry");
function normalizeColor(c) {
    if (!c)
        return [];
    if (Array.isArray(c))
        return c.map(String);
    return [String(c)];
}
function toNumber(v, fallback = 0) {
    if (typeof v === "number")
        return v;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
}
function buildTypedAndMeta(p) {
    const typed = {};
    // typed.sourceId = p.id != null ? String(p.id) : null;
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
    // Build meta by shallow copying and removing typed keys
    const meta = { ...p };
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
    for (const k of keysToRemove)
        delete meta[k];
    // attach a source marker
    if (p._sourceFile)
        meta._sourceFile = p._sourceFile;
    return { typed, meta };
}
async function main() {
    const missing = DATA_FILES.filter((f) => !fs.existsSync(f));
    if (missing.length) {
        console.error("Missing data files:", missing);
        process.exit(1);
    }
    let rawProducts = [];
    for (const f of DATA_FILES) {
        const raw = fs.readFileSync(f, "utf-8");
        try {
            const arr = JSON.parse(raw);
            // annotate source
            arr.forEach((x) => (x._sourceFile = path.basename(f)));
            rawProducts = rawProducts.concat(arr);
        }
        catch (e) {
            console.error(`Failed to parse ${f}:`, e);
            process.exit(1);
        }
    }
    console.log(`Loaded ${rawProducts.length} products from ${DATA_FILES.length} files`);
    if (FORCE_CLEAN) {
        console.log("--clean specified: deleting all existing products (destructive replace)");
        if (!DRY_RUN) {
            await prisma.product.deleteMany();
        }
        else {
            console.log("DRY RUN: skip deleteMany()");
        }
    }
    let created = 0;
    let updated = 0;
    for (let i = 0; i < rawProducts.length; i++) {
        const rawP = rawProducts[i];
        const { typed, meta } = buildTypedAndMeta(rawP);
        const dataForDb = {
            ...typed,
            meta,
        };
        if (DRY_RUN) {
            console.log(`[DRY] ${i + 1}/${rawProducts.length}:`, dataForDb.sku ?? dataForDb.productName);
            continue;
        }
        if (FORCE_CLEAN) {
            await prisma.product.create({ data: dataForDb });
            created++;
            console.log(`Created ${i + 1}/${rawProducts.length} (${dataForDb.sku ?? dataForDb.name})`);
            continue;
        }
        // non-destructive mode: try update by sku then create
        const matchPredicate = dataForDb.sku ? { sku: dataForDb.sku } : dataForDb.productName ? { productName: dataForDb.productName } : null;
        if (matchPredicate) {
            const existing = await prisma.product.findFirst({ where: matchPredicate });
            if (existing) {
                await prisma.product.update({ where: { id: existing.id }, data: dataForDb });
                updated++;
                console.log(`Updated ${i + 1}/${rawProducts.length} (${dataForDb.sku ?? dataForDb.productName})`);
                continue;
            }
        }
        await prisma.product.create({ data: dataForDb });
        created++;
        console.log(`Created ${i + 1}/${rawProducts.length} (${dataForDb.sku ?? dataForDb.productName})`);
    }
    console.log(`Seeding finished. Created: ${created}, Updated: ${updated}`);
}
main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
// chạy reset db
// npx prisma db push --force-reset
// seed data: npm run prisma:seed
