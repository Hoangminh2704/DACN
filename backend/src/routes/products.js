"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
const prisma = new client_1.PrismaClient();
router.get("/products", async (req, res) => {
    try {
        const { page = "1", limit = "10", type, brand, search } = req.query;
        console.log("👉 [DEBUG] Search Param Received:", search);
        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.max(1, parseInt(limit));
        const skip = (pageNum - 1) * limitNum;
        let where = {};
        const andConditions = [];
        if (search) {
            const searchTerm = String(search).trim();
            if (searchTerm.length > 0) {
                console.log("👉 [DEBUG] Processing Search Term:", searchTerm);
                andConditions.push({
                    OR: [
                        { productName: { contains: searchTerm, mode: "insensitive" } },
                        { brand: { contains: searchTerm, mode: "insensitive" } },
                        { description: { contains: searchTerm, mode: "insensitive" } },
                    ],
                });
            }
        }
        if (type && String(type).trim()) {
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
        if (andConditions.length > 0) {
            where = { AND: andConditions };
        }
        console.log("👉 [DEBUG] FINAL PRISMA WHERE:", JSON.stringify(where, null, 2));
        const total = await prisma.product.count({ where });
        const products = await prisma.product.findMany({
            where,
            skip,
            take: limitNum,
            orderBy: { id: "asc" },
        });
        const mappedProducts = products.map((p) => ({
            ...p,
            id: p.id,
            productName: p.productName || "No Name",
            productType: p.productType || p.category || "Uncategorized",
            imageUrl: p.imageUrl || "https://placehold.co/400",
            price: Number(p.price || 0),
            oldPrice: Number(p.oldPrice || 0),
            color: Array.isArray(p.color) ? p.color : [],
            state: (p.quantity ?? 0) > 0 ? "available" : "sold",
        }));
        res.json({
            products: mappedProducts,
            total,
            page: pageNum,
            limit: limitNum,
            totalPages: Math.ceil(total / limitNum),
        });
    }
    catch (error) {
        console.error("❌ API ERROR:", error);
        res
            .status(500)
            .json({ error: "Internal Server Error", details: error.message });
    }
});
exports.default = router;
