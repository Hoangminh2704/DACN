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
        const { storeId, search, type, brand, page, limit } = filters;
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
        const where = andConditions.length > 0 ? { AND: andConditions } : {};
        const shouldPaginate = Number.isFinite(page) &&
            Number.isFinite(limit) &&
            (page ?? 0) > 0 &&
            (limit ?? 0) > 0;
        const skip = shouldPaginate
            ? (page - 1) * limit
            : undefined;
        const take = shouldPaginate ? limit : undefined;
        if (shouldPaginate) {
            const [total, products] = await Promise.all([
                prisma_1.default.product.count({ where }),
                prisma_1.default.product.findMany({
                    where,
                    orderBy: { createdAt: "desc" },
                    skip,
                    take,
                }),
            ]);
            return {
                products,
                total,
                page: page,
                limit: limit,
                totalPages: Math.max(1, Math.ceil(total / limit)),
            };
        }
        return prisma_1.default.product.findMany({
            where,
            orderBy: { createdAt: "desc" },
        });
    }
    /**
     * Get product by ID
     */
    async getProductById(id) {
        const product = await prisma_1.default.product.findUnique({
            where: { id },
        });
        if (!product) {
            throw new errorHandler_1.AppError("Product not found", 404);
        }
        return product;
    }
    /**
     * Create new product
     */
    async createProduct(data) {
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
        // Sync to Qdrant immediately after creation (non-blocking)
        void QdrantVectorService_1.default.syncProductToVectorDB(product);
        return product;
    }
    /**
     * Update product
     */
    async updateProduct(id, data) {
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
        void QdrantVectorService_1.default.syncProductToVectorDB(product);
        return product;
    }
    /**
     * Delete product
     */
    async deleteProduct(id) {
        // Check if product exists
        const existing = await prisma_1.default.product.findUnique({ where: { id } });
        if (!existing) {
            throw new errorHandler_1.AppError("Product not found", 404);
        }
        void QdrantVectorService_1.default.deleteProductFromVectorDB(existing.id);
        await prisma_1.default.product.delete({ where: { id } });
        return { message: "Product deleted successfully" };
    }
}
exports.ProductService = ProductService;
exports.default = new ProductService();
