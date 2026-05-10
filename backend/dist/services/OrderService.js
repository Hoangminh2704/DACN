"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderService = void 0;
// src/services/OrderService.ts
const prisma_1 = __importDefault(require("../utils/prisma"));
const errorHandler_1 = require("../middlewares/errorHandler");
class OrderService {
    /**
     * Generate unique order ID
     */
    generateOrderId() {
        return `ORD-${Date.now()}`;
    }
    /**
     * Helper: Find variant in variants JSON array
     */
    findVariantInJson(variantsJson, selectedColor, selectedSize) {
        if (!variantsJson || !Array.isArray(variantsJson)) {
            return null;
        }
        const newFormatVariant = variantsJson.find((v) => {
            const colorMatch = !selectedColor || v.tier1 === selectedColor;
            const sizeMatch = !selectedSize || v.tier2 === selectedSize;
            return colorMatch && sizeMatch;
        });
        if (newFormatVariant) {
            return newFormatVariant;
        }
        // For old format, return the first (and only) variant if color is in colors array
        const oldFormatVariant = variantsJson.find((v) => {
            if (v.colors && Array.isArray(v.colors)) {
                // If no color selected or color is in the colors array
                if (!selectedColor || v.colors.includes(selectedColor)) {
                    // Check size if sizes array exists
                    if (v.sizes && Array.isArray(v.sizes) && v.sizes.length > 0) {
                        return !selectedSize || v.sizes.includes(selectedSize);
                    }
                    return true;
                }
            }
            return false;
        });
        return oldFormatVariant || null;
    }
    /**
     * Helper: Update stock in variants JSON array
     */
    updateVariantStock(variantsJson, selectedColor, selectedSize, quantityToDeduct) {
        if (!variantsJson || !Array.isArray(variantsJson)) {
            throw new errorHandler_1.AppError("Invalid variants data", 500);
        }
        // Create a copy to modify
        const updatedVariants = variantsJson.map((v) => {
            if (v.tier1 !== undefined) {
                const colorMatch = !selectedColor || v.tier1 === selectedColor;
                const sizeMatch = !selectedSize || v.tier2 === selectedSize;
                if (colorMatch && sizeMatch) {
                    return {
                        ...v,
                        stock: v.stock - quantityToDeduct,
                    };
                }
                return v;
            }
            if (v.colors && Array.isArray(v.colors)) {
                // For old format, just decrement the total stock
                // (since it's shared across all colors)
                if (!selectedColor || v.colors.includes(selectedColor)) {
                    if (v.sizes && Array.isArray(v.sizes) && v.sizes.length > 0) {
                        if (!selectedSize || v.sizes.includes(selectedSize)) {
                            return {
                                ...v,
                                stock: v.stock - quantityToDeduct,
                            };
                        }
                    }
                    else {
                        return {
                            ...v,
                            stock: v.stock - quantityToDeduct,
                        };
                    }
                }
                return v;
            }
            return v;
        });
        return updatedVariants;
    }
    /**
     * Create new order with transaction and robust stock management
     */
    async createOrder(data) {
        const { customerName, customerPhone, customerEmail, address, items, total, storeId, customerId, } = data;
        // Validate store exists
        const store = await prisma_1.default.store.findUnique({
            where: { id: storeId },
        });
        if (!store) {
            throw new errorHandler_1.AppError("Store not found", 404);
        }
        const result = await prisma_1.default.$transaction(async (tx) => {
            // ==========================================
            // STEP 1: VALIDATE & PREPARE STOCK UPDATES
            // ==========================================
            const stockUpdates = [];
            for (const item of items) {
                if (!item.id) {
                    console.warn(`Skipping item without productId`);
                    continue;
                }
                const productId = Number(item.id);
                const quantity = Number(item.quantity);
                const selectedColor = item.color;
                const selectedSize = item.size;
                // Fetch product from database
                const product = await tx.product.findUnique({
                    where: { id: productId },
                    select: {
                        id: true,
                        productName: true,
                        quantity: true, // Total stock for simple products
                        variants: true, // JSON array for variant products
                        stockStatus: true,
                    },
                });
                if (!product) {
                    throw new errorHandler_1.AppError(`Product with ID ${productId} not found`, 404);
                }
                // --- CASE A: SIMPLE PRODUCT (No variants) ---
                if (!product.variants || product.variants === null) {
                    if (product.quantity < quantity) {
                        throw new errorHandler_1.AppError(`Insufficient stock for "${product.productName}". Available: ${product.quantity}, Requested: ${quantity}`, 400);
                    }
                    // Decrement simple product stock
                    stockUpdates.push(tx.product.update({
                        where: { id: productId },
                        data: {
                            quantity: { decrement: quantity },
                            stockStatus: product.quantity - quantity === 0
                                ? "OUT_OF_STOCK"
                                : "IN_STOCK",
                        },
                    }));
                }
                else {
                    let variantsArray;
                    try {
                        // Parse JSON (it might be already parsed by Prisma)
                        variantsArray =
                            typeof product.variants === "string"
                                ? JSON.parse(product.variants)
                                : product.variants;
                    }
                    catch (error) {
                        throw new errorHandler_1.AppError(`Invalid variants data for product ${productId}`, 500);
                    }
                    // Find matching variant
                    const matchingVariant = this.findVariantInJson(variantsArray, selectedColor, selectedSize);
                    if (!matchingVariant) {
                        throw new errorHandler_1.AppError(`Variant not found for "${product.productName}" with options: ${selectedColor || "N/A"} / ${selectedSize || "N/A"}`, 404);
                    }
                    if (matchingVariant.stock < quantity) {
                        throw new errorHandler_1.AppError(`Insufficient stock for "${product.productName}" (${selectedColor || "N/A"} / ${selectedSize || "N/A"}). Available: ${matchingVariant.stock}, Requested: ${quantity}`, 400);
                    }
                    // Update variant stock in JSON array
                    const updatedVariants = this.updateVariantStock(variantsArray, selectedColor, selectedSize, quantity);
                    // Calculate new total quantity (sum of all variant stocks)
                    const newTotalQuantity = updatedVariants.reduce((sum, v) => sum + (v.stock || 0), 0);
                    // Update product with new variants JSON and total quantity
                    stockUpdates.push(tx.product.update({
                        where: { id: productId },
                        data: {
                            variants: updatedVariants, // Update entire JSON
                            quantity: newTotalQuantity, // Update total stock
                            stockStatus: newTotalQuantity === 0 ? "OUT_OF_STOCK" : "IN_STOCK",
                        },
                    }));
                }
            }
            // ==========================================
            // STEP 2: CREATE ORDER
            // ==========================================
            const newOrder = await tx.order.create({
                data: {
                    id: this.generateOrderId(),
                    customerName,
                    customerPhone,
                    customerEmail: customerEmail || "",
                    address: address || "",
                    total: Number(total),
                    status: "PENDING",
                    storeId: storeId,
                    customerId: customerId || null,
                    items: {
                        create: items.map((item) => ({
                            productId: item.id ? Number(item.id) : null,
                            productName: item.productName || item.name || "Unknown Product",
                            price: Number(item.price),
                            quantity: Number(item.quantity),
                            selectedColor: item.color || null,
                            selectedSize: item.size || null,
                        })),
                    },
                },
                include: {
                    items: true,
                },
            });
            // ==========================================
            // STEP 3: UPDATE STOCK
            // ==========================================
            await Promise.all(stockUpdates);
            // ==========================================
            // STEP 4: CLEAR USER'S CART (if logged in)
            // ==========================================
            if (customerId) {
                // Find user's cart
                const userCart = await tx.cart.findUnique({
                    where: { userId: customerId },
                });
                if (userCart) {
                    // Delete all cart items
                    await tx.cartItem.deleteMany({
                        where: { cartId: userCart.id },
                    });
                }
            }
            return newOrder;
        }, {
            maxWait: 10000, // Max wait time: 10s
            timeout: 15000, // Transaction timeout: 15s
        });
        return result;
    }
    /**
     * Get orders by store ID
     */
    async getOrdersByStoreId(storeId) {
        // Debug: Check if any orders exist with similar storeId
        const allOrders = await prisma_1.default.order.findMany({
            select: {
                id: true,
                storeId: true,
                customerName: true,
            },
            take: 5,
            orderBy: { createdAt: "desc" },
        });
        const orders = await prisma_1.default.order.findMany({
            where: { storeId },
            include: { items: true },
            orderBy: { createdAt: "desc" },
        });
        // Debug: If no orders found, try case-insensitive search
        if (orders.length === 0) {
            const ordersInsensitive = await prisma_1.default.$queryRaw `
        SELECT id, "storeId", "customerName", total, status 
        FROM "Order" 
        WHERE LOWER("storeId") = LOWER(${storeId})
        LIMIT 5
      `;
        }
        return orders;
    }
    /**
     * Get count of pending orders for a store
     */
    async getPendingOrdersCount(storeId) {
        const count = await prisma_1.default.order.count({
            where: {
                storeId,
                status: "PENDING",
            },
        });
        return count;
    }
    /**
     * Get order by ID
     */
    async getOrderById(orderId) {
        const order = await prisma_1.default.order.findUnique({
            where: { id: orderId },
            include: { items: true },
        });
        if (!order) {
            throw new errorHandler_1.AppError("Order not found", 404);
        }
        return order;
    }
    /**
     * Update order status
     */
    async updateOrderStatus(orderId, status) {
        const order = await prisma_1.default.order.update({
            where: { id: orderId },
            data: { status },
            include: { items: true },
        });
        return order;
    }
    // ==========================================
    // CUSTOMER ORDER MANAGEMENT (NEW)
    // ==========================================
    /**
     * Get orders for a specific customer
     */
    async getMyOrders(customerId) {
        const orders = await prisma_1.default.order.findMany({
            where: { customerId },
            include: {
                store: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        logoUrl: true,
                    },
                },
                items: {
                    include: {
                        product: {
                            select: {
                                id: true,
                                productName: true,
                                imageUrl: true,
                                price: true,
                            },
                        },
                    },
                },
            },
            orderBy: { createdAt: "desc" },
        });
        return orders;
    }
    /**
     * Get order detail for a specific customer
     * Ensures customer can only access their own orders
     */
    async getMyOrderDetail(customerId, orderId) {
        const order = await prisma_1.default.order.findFirst({
            where: {
                id: orderId,
                customerId: customerId,
            },
            include: {
                store: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                        logoUrl: true,
                        bannerUrl: true,
                        description: true,
                    },
                },
                items: {
                    include: {
                        product: {
                            select: {
                                id: true,
                                productName: true,
                                imageUrl: true,
                                price: true,
                                category: true,
                                attributes: true, // Contains brand, discount, etc.
                            },
                        },
                    },
                },
            },
        });
        if (!order) {
            throw new errorHandler_1.AppError("Order not found or you don't have permission to access it", 404);
        }
        return order;
    }
    /**
     * Cancel order (only if status is PENDING)
     */
    async cancelMyOrder(customerId, orderId) {
        // Check if order exists and belongs to customer
        const order = await prisma_1.default.order.findFirst({
            where: {
                id: orderId,
                customerId: customerId,
            },
        });
        if (!order) {
            throw new errorHandler_1.AppError("Order not found or you don't have permission to cancel it", 404);
        }
        // Check if order can be cancelled
        if (order.status !== "PENDING") {
            throw new errorHandler_1.AppError(`Cannot cancel order with status: ${order.status}. Only PENDING orders can be cancelled.`, 400);
        }
        // Update order status to CANCELLED
        const updatedOrder = await prisma_1.default.order.update({
            where: { id: orderId },
            data: { status: "CANCELLED" },
            include: {
                store: {
                    select: {
                        id: true,
                        name: true,
                        slug: true,
                    },
                },
                items: true,
            },
        });
        return updatedOrder;
    }
}
exports.OrderService = OrderService;
exports.default = new OrderService();
