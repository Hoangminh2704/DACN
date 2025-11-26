import { PrismaClient } from "@prisma/client";
import * as fs from "fs";
import * as path from "path";

const prisma = new PrismaClient();

const PRODUCTS_PATH =
    process.env.SEED_PRODUCTS_PATH || path.resolve(__dirname, "../../src/Data/products.json");
const FORCE_CLEAN = process.env.SEED_FORCE_CLEAN === "true" || process.argv.includes("--clean");
const DRY_RUN = process.env.SEED_DRY === "true" || process.argv.includes("--dry");

type RawProduct = any;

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

function mapProduct(p: RawProduct) {
    return {
        sku: p.id ? String(p.id) : undefined,
        name: p.productName ?? p.name ?? "",
        productName: p.productName ?? "",
        productType: p.productType ?? p.type ?? "",
        category: p.productType ?? p.category ?? "",
        price: toNumber(p.price, 0),
        oldPrice: p.oldPrice != null ? toNumber(p.oldPrice, undefined) : null,
        state: p.state ?? "",
        image: p.image ?? p.imageUrl ?? "",
        imageUrl: p.imageUrl ?? p.image ?? "",
        brand: p.brand ?? "",
        color: normalizeColor(p.color),
        quantity: Math.max(0, Math.floor(toNumber(p.quantity, 0))),
        description: p.description ?? "",
        discount: p.discount ?? null,
    } as any;
}

async function main() {
    if (!fs.existsSync(PRODUCTS_PATH)) {
        console.error(`products.json not found at ${PRODUCTS_PATH}`);
        process.exit(1);
    }

    const raw = fs.readFileSync(PRODUCTS_PATH, "utf-8");
    let products: RawProduct[] = [];
    try {
        products = JSON.parse(raw) as RawProduct[];
    } catch (e) {
        console.error("Failed to parse products.json:", e);
        process.exit(1);
    }

    console.log(`Seeding ${products.length} products from ${PRODUCTS_PATH}`);

    if (FORCE_CLEAN) {
        console.log("--clean specified: deleting all existing products (dev only)");
        if (!DRY_RUN) {
            await prisma.product.deleteMany();
        } else {
            console.log("DRY RUN: skip deleteMany()");
        }
    }

    let created = 0;
    let updated = 0;

    for (let i = 0; i < products.length; i++) {
        const rawP = products[i];
        const data = mapProduct(rawP);

        if (DRY_RUN) {
            console.log(`[DRY] ${i + 1}/${products.length}:`, data.sku ?? data.name);
            continue;
        }

        // Prefer matching by SKU if present, otherwise by name
        const matchPredicate = data.sku ? { sku: data.sku } : data.name ? { name: data.name } : null;

        if (matchPredicate) {
            const existing = await prisma.product.findFirst({ where: matchPredicate });
            if (existing) {
                await prisma.product.update({ where: { id: existing.id }, data });
                updated++;
                console.log(`Updated ${i + 1}/${products.length} (${data.sku ?? data.name})`);
                continue;
            }
        }

        await prisma.product.create({ data });
        created++;
        console.log(`Created ${i + 1}/${products.length} (${data.sku ?? data.name})`);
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
