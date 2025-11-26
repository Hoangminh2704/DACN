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

app.get("/api/products", async (req, res) => {
    try {
        // support pagination query params: ?page=1&limit=8
        const page = Math.max(1, Number(req.query.page ?? 1));
        const limit = Math.max(0, Number(req.query.limit ?? 0));

        if (limit > 0) {
            const total = await prisma.product.count();
            const skip = (page - 1) * limit;
            const products = await prisma.product.findMany({ skip, take: limit });

            const mapped = products.map((p) => ({
                id: p.id,
                name: p.name ?? p.productName ?? "",
                sku: p.sku ?? "",
                category: p.category ?? "",
                price: Number(p.price ?? 0),
                stockStatus: (p.stockStatus as unknown) as string,
                image: p.image ?? p.imageUrl ?? "",
                productName: p.productName ?? "",
                productType: p.productType ?? "",
                imageUrl: p.imageUrl ?? "",
                oldPrice: p.oldPrice ?? 0,
                state: p.state ?? "",
                discount: p.discount ?? null,
                description: p.description ?? "",
                brand: p.brand ?? "",
                color: Array.isArray(p.color) ? p.color : p.color ? [String(p.color)] : [],
                quantity: Number(p.quantity ?? 0),
            }));

            res.setHeader('x-total-count', String(total));
            return res.json({ products: mapped, total });
        }

        // fallback: return all products when no limit provided
        const products = await prisma.product.findMany();
        const mapped = products.map((p) => ({
            id: p.id,
            name: p.name ?? p.productName ?? "",
            sku: p.sku ?? "",
            category: p.category ?? "",
            price: Number(p.price ?? 0),
            stockStatus: (p.stockStatus as unknown) as string,
            image: p.image ?? p.imageUrl ?? "",
            productName: p.productName ?? "",
            productType: p.productType ?? "",
            imageUrl: p.imageUrl ?? "",
            oldPrice: p.oldPrice ?? 0,
            state: p.state ?? "",
            discount: p.discount ?? null,
            description: p.description ?? "",
            brand: p.brand ?? "",
            color: Array.isArray(p.color) ? p.color : p.color ? [String(p.color)] : [],
            quantity: Number(p.quantity ?? 0),
        }));

        return res.json(mapped);
    } catch (e) {
        // eslint-disable-next-line no-console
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
                    prisma.product.update({ where: { id: p.id }, data: { stockStatus: required as any } })
                );
            }
        }

        if (updates.length > 0) {
            await Promise.all(updates);
        }

        // return fresh list
        const refreshed = await prisma.product.findMany();
        const mapped = refreshed.map((p) => ({
            id: p.id,
            name: p.name ?? p.productName ?? "",
            sku: p.sku ?? "",
            category: p.category ?? "",
            price: Number(p.price ?? 0),
            stockStatus: (p.stockStatus as unknown) as string,
            image: p.image ?? p.imageUrl ?? "",
            productName: p.productName ?? "",
            productType: p.productType ?? "",
            imageUrl: p.imageUrl ?? "",
            oldPrice: p.oldPrice ?? 0,
            state: p.state ?? "",
            discount: p.discount ?? null,
            description: p.description ?? "",
            brand: p.brand ?? "",
            color: Array.isArray(p.color) ? p.color : p.color ? [String(p.color)] : [],
            quantity: Number(p.quantity ?? 0),
        }));

        res.json({ updated: updates.length, products: mapped });
    } catch (e) {
        // eslint-disable-next-line no-console
        console.error("POST /api/products/sync error:", e);
        res.status(500).json({ error: "Failed to sync product stockStatus" });
    }
});

app.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Backend server listening on http://localhost:${PORT}`);
});
