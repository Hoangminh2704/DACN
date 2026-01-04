"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductService = void 0;
// src/services/ProductService.ts
const prisma_1 = __importDefault(require("../utils/prisma"));
const errorHandler_1 = require("../middlewares/errorHandler");
const QdrantVectorService_1 = __importDefault(require("./QdrantVectorService")); // Qdrant Vector Sync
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
                    { description: { contains: search, mode: "insensitive" } },
                    { category: { contains: search, mode: "insensitive" } },
                    { sku: { contains: search, mode: "insensitive" } },
                ],
            });
        }
        // Type/Category filter
        if (type && type.trim()) {
            andConditions.push({
                category: { equals: type, mode: "insensitive" },
            });
        }
        // Brand filter - note: brand is now stored in attributes JSONB field
        // This is a placeholder for future JSONB query implementation
        if (brand && brand.trim()) {
            console.log("⚠️ Brand filter needs JSONB query support - feature pending");
        }
        const where = andConditions.length > 0 ? { AND: andConditions } : {};
        console.log("📋 Prisma WHERE:", JSON.stringify(where, null, 2));
        const products = await prisma_1.default.product.findMany({
            where,
            orderBy: { createdAt: "desc" },
        });
        console.log(`✅ Found ${products.length} products for storeId: ${storeId}`);
        // Debug: Check if attributes and variants are returned
        if (products.length > 0) {
            console.log("🔍 Sample product attributes:", products[0].attributes);
            console.log("🔍 Sample product variants:", products[0].variants);
        }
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
        console.log("📝 Service: Creating product:", data.productName);
        // Validate storeId exists
        const store = await prisma_1.default.store.findUnique({
            where: { id: data.storeId },
        });
        if (!store) {
            throw new errorHandler_1.AppError("Store not found", 404);
        }
        // Build attributes object for extra fields
        const attributes = {};
        if (data.brand)
            attributes.brand = data.brand;
        if (data.discount)
            attributes.discount = String(data.discount);
        const product = await prisma_1.default.product.create({
            data: {
                storeId: data.storeId,
                productName: data.productName,
                price: data.price,
                quantity: data.quantity,
                category: data.category,
                description: data.description,
                imageUrl: data.imageUrl || "https://via.placeholder.com/300",
                imageUrls: data.imageUrls || [],
                sku: data.sku || `SKU-${Date.now()}`,
                oldPrice: data.oldPrice,
                stockStatus: data.stockStatus || (data.quantity > 0 ? "IN_STOCK" : "OUT_OF_STOCK"),
                // JSONB fields
                attributes: data.attributes || undefined,
                variants: data.variants || undefined,
                // Metadata fields
                order: data.order,
                ratingRate: data.ratingRate,
                ratingCount: data.ratingCount,
                link: data.link,
            },
        });
        console.log("✅ Product created:", product.id);
        // 🔥 Real-time Vector DB Sync to Qdrant
        // Sync to Qdrant immediately after creation (non-blocking)
        QdrantVectorService_1.default.syncProductToVectorDB(product).catch((error) => {
            console.error("Vector sync failed but product was created:", error);
        });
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
        // Basic fields
        if (data.productName !== undefined)
            updateData.productName = data.productName;
        if (data.price !== undefined)
            updateData.price = data.price;
        if (data.quantity !== undefined) {
            updateData.quantity = data.quantity;
            // Auto-update stock status based on quantity
            updateData.stockStatus = data.quantity > 0 ? "IN_STOCK" : "OUT_OF_STOCK";
        }
        if (data.stockStatus !== undefined)
            updateData.stockStatus = data.stockStatus;
        if (data.category !== undefined)
            updateData.category = data.category;
        if (data.description !== undefined)
            updateData.description = data.description;
        if (data.imageUrl !== undefined)
            updateData.imageUrl = data.imageUrl;
        if (data.imageUrls !== undefined)
            updateData.imageUrls = data.imageUrls;
        if (data.sku !== undefined)
            updateData.sku = data.sku;
        if (data.oldPrice !== undefined)
            updateData.oldPrice = data.oldPrice;
        // JSONB fields
        if (data.attributes !== undefined)
            updateData.attributes = data.attributes;
        if (data.variants !== undefined)
            updateData.variants = data.variants;
        // Metadata fields
        if (data.order !== undefined)
            updateData.order = data.order;
        if (data.ratingRate !== undefined)
            updateData.ratingRate = data.ratingRate;
        if (data.ratingCount !== undefined)
            updateData.ratingCount = data.ratingCount;
        if (data.link !== undefined)
            updateData.link = data.link;
        const product = await prisma_1.default.product.update({
            where: { id },
            data: updateData,
        });
        console.log("✅ Product updated:", product.id);
        // 🔥 Real-time Vector DB Sync to Qdrant
        QdrantVectorService_1.default.syncProductToVectorDB(product).catch((error) => {
            console.error("Vector sync failed but product was updated:", error);
        });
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
        // 🔥 Remove from Qdrant before deleting from database
        QdrantVectorService_1.default.deleteProductFromVectorDB(existing.id).catch((error) => {
            console.error("Vector deletion failed but proceeding with DB deletion:", error);
        });
        await prisma_1.default.product.delete({ where: { id } });
        console.log("✅ Product deleted:", id);
        return { message: "Product deleted successfully" };
    }
}
exports.ProductService = ProductService;
exports.default = new ProductService();
