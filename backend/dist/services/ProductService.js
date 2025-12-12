"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductService = void 0;
// src/services/ProductService.ts
const prisma_1 = __importDefault(require("../utils/prisma"));
const errorHandler_1 = require("../middlewares/errorHandler");
class ProductService {
    /**
     * Get products with filters
     */
    async getProducts(filters) {
        const { storeId, search, type, brand } = filters;
        console.log("🔍 Service: Fetching products with filters:", filters);
        // Build where clause
        const andConditions = [{ storeId }];
        // Search filter
        if (search && search.trim()) {
            andConditions.push({
                OR: [
                    { productName: { contains: search, mode: "insensitive" } },
                    { brand: { contains: search, mode: "insensitive" } },
                    { description: { contains: search, mode: "insensitive" } },
                    { category: { contains: search, mode: "insensitive" } },
                ],
            });
        }
        // Type/Category filter
        if (type && type.trim()) {
            andConditions.push({
                OR: [
                    { productType: { equals: type, mode: "insensitive" } },
                    { category: { equals: type, mode: "insensitive" } },
                ],
            });
        }
        // Brand filter
        if (brand && brand.trim()) {
            andConditions.push({
                brand: { equals: brand, mode: "insensitive" },
            });
        }
        const where = andConditions.length > 0 ? { AND: andConditions } : {};
        console.log("📋 Prisma WHERE:", JSON.stringify(where, null, 2));
        const products = await prisma_1.default.product.findMany({
            where,
            orderBy: { createdAt: "desc" },
        });
        console.log(`✅ Found ${products.length} products for storeId: ${storeId}`);
        return products;
    }
    /**
     * Get product by ID
     */
    async getProductById(id) {
        console.log("📥 Service: Fetching product with ID:", id);
        const product = await prisma_1.default.product.findUnique({
            where: { id },
        });
        if (!product) {
            console.warn("⚠️ Product not found for ID:", id);
            throw new errorHandler_1.AppError("Product not found", 404);
        }
        console.log("✅ Product found:", product.productName);
        return product;
    }
    /**
     * Create new product
     */
    async createProduct(data) {
        console.log("📝 Service: Creating product:", data.name);
        // Validate storeId exists
        const store = await prisma_1.default.store.findUnique({
            where: { id: data.storeId },
        });
        if (!store) {
            throw new errorHandler_1.AppError("Store not found", 404);
        }
        const product = await prisma_1.default.product.create({
            data: {
                storeId: data.storeId,
                productName: data.name,
                price: data.price,
                quantity: data.quantity,
                category: data.category,
                description: data.description,
                imageUrl: data.imageUrl || "https://via.placeholder.com/300",
                brand: data.brand,
                sku: data.sku || `SKU-${Date.now()}`,
                oldPrice: data.oldPrice,
                discount: data.discount ? String(data.discount) : null,
                stockStatus: data.quantity > 0 ? "IN_STOCK" : "OUT_OF_STOCK",
                state: data.quantity > 0 ? "available" : "sold",
            },
        });
        console.log("✅ Product created:", product.id);
        return product;
    }
    /**
     * Update product
     */
    async updateProduct(id, data) {
        console.log("📝 Service: Updating product:", id);
        // Check if product exists
        const existing = await prisma_1.default.product.findUnique({ where: { id } });
        if (!existing) {
            throw new errorHandler_1.AppError("Product not found", 404);
        }
        const updateData = {};
        if (data.name !== undefined)
            updateData.productName = data.name;
        if (data.price !== undefined)
            updateData.price = data.price;
        if (data.quantity !== undefined) {
            updateData.quantity = data.quantity;
            updateData.stockStatus = data.quantity > 0 ? "IN_STOCK" : "OUT_OF_STOCK";
            updateData.state = data.quantity > 0 ? "available" : "sold";
        }
        if (data.category !== undefined)
            updateData.category = data.category;
        if (data.description !== undefined)
            updateData.description = data.description;
        if (data.imageUrl !== undefined)
            updateData.imageUrl = data.imageUrl;
        if (data.brand !== undefined)
            updateData.brand = data.brand;
        if (data.sku !== undefined)
            updateData.sku = data.sku;
        if (data.oldPrice !== undefined)
            updateData.oldPrice = data.oldPrice;
        if (data.discount !== undefined)
            updateData.discount = data.discount ? String(data.discount) : null;
        const product = await prisma_1.default.product.update({
            where: { id },
            data: updateData,
        });
        console.log("✅ Product updated:", product.id);
        return product;
    }
    /**
     * Delete product
     */
    async deleteProduct(id) {
        console.log("🗑️ Service: Deleting product:", id);
        // Check if product exists
        const existing = await prisma_1.default.product.findUnique({ where: { id } });
        if (!existing) {
            throw new errorHandler_1.AppError("Product not found", 404);
        }
        await prisma_1.default.product.delete({ where: { id } });
        console.log("✅ Product deleted:", id);
        return { message: "Product deleted successfully" };
    }
}
exports.ProductService = ProductService;
exports.default = new ProductService();
