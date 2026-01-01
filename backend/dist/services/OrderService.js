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
        // ✅ NEW FORMAT: { tier1: "Red", tier2: "L", stock: 10, price: 20000 }
        const newFormatVariant = variantsJson.find((v) => {
            const colorMatch = !selectedColor || v.tier1 === selectedColor;
            const sizeMatch = !selectedSize || v.tier2 === selectedSize;
            return colorMatch && sizeMatch;
        });
        if (newFormatVariant) {
            return newFormatVariant;
        }
        // ✅ OLD FORMAT: { colors: ["Red", "Blue"], sizes: [], stock: 45 }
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
            // ✅ NEW FORMAT: Match by tier1/tier2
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
            // ✅ OLD FORMAT: Has colors/sizes arrays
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
        const { customerName, customerPhone, customerEmail, address, items, total, storeId, customerId, // ✅ Optional customerId for logged-in users
         } = data;
        console.log(`📦 Service: Creating order for storeId: ${storeId}`);
        if (customerId) {
            console.log(`👤 Customer ID: ${customerId} (Logged-in user)`);
        }
        else {
            console.log(`👤 Guest checkout (No customer ID)`);
        }
        // Validate store exists
        const store = await prisma_1.default.store.findUnique({
            where: { id: storeId },
        });
        if (!store) {
            throw new errorHandler_1.AppError("Store not found", 404);
        }
        // 🔥 MAIN TRANSACTION: Create order + Update stock + Clear cart
        const result = await prisma_1.default.$transaction(async (tx) => {
            // ==========================================
            // STEP 1: VALIDATE & PREPARE STOCK UPDATES
            // ==========================================
            const stockUpdates = [];
            for (const item of items) {
                if (!item.id) {
                    console.warn(`⚠️ Skipping item without productId`);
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
                console.log(`📦 Processing: ${product.productName}`);
                console.log(`   Requested quantity: ${quantity}`);
                console.log(`   Selected: ${selectedColor || "N/A"} / ${selectedSize || "N/A"}`);
                // --- CASE A: SIMPLE PRODUCT (No variants) ---
                if (!product.variants || product.variants === null) {
                    console.log(`   Type: Simple Product`);
                    console.log(`   Available stock: ${product.quantity}`);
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
                    console.log(`   ✅ Stock will be decremented by ${quantity}`);
                }
                // --- CASE B: VARIANT PRODUCT (Has variants JSON) ---
                else {
                    console.log(`   Type: Variant Product`);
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
                    console.log(`   Total variants: ${variantsArray.length}`);
                    // Find matching variant
                    const matchingVariant = this.findVariantInJson(variantsArray, selectedColor, selectedSize);
                    if (!matchingVariant) {
                        throw new errorHandler_1.AppError(`Variant not found for "${product.productName}" with options: ${selectedColor || "N/A"} / ${selectedSize || "N/A"}`, 404);
                    }
                    console.log(`   Found variant:`, matchingVariant);
                    console.log(`   Available stock: ${matchingVariant.stock}`);
                    if (matchingVariant.stock < quantity) {
                        throw new errorHandler_1.AppError(`Insufficient stock for "${product.productName}" (${selectedColor || "N/A"} / ${selectedSize || "N/A"}). Available: ${matchingVariant.stock}, Requested: ${quantity}`, 400);
                    }
                    // Update variant stock in JSON array
                    const updatedVariants = this.updateVariantStock(variantsArray, selectedColor, selectedSize, quantity);
                    console.log(`   ✅ Variant stock will be updated`);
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
            console.log(`📝 Creating order...`);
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
            console.log(`✅ Order created: ${newOrder.id}`);
            // ==========================================
            // STEP 3: UPDATE STOCK
            // ==========================================
            console.log(`📦 Updating stock for ${stockUpdates.length} products...`);
            await Promise.all(stockUpdates);
            console.log(`✅ Stock updated successfully`);
            // ==========================================
            // STEP 4: CLEAR USER'S CART (if logged in)
            // ==========================================
            if (customerId) {
                console.log(`🛒 Clearing cart for customer: ${customerId}`);
                // Find user's cart
                const userCart = await tx.cart.findUnique({
                    where: { userId: customerId },
                });
                if (userCart) {
                    // Delete all cart items
                    await tx.cartItem.deleteMany({
                        where: { cartId: userCart.id },
                    });
                    console.log(`✅ Cart cleared`);
                }
            }
            return newOrder;
        }, {
            maxWait: 10000, // Max wait time: 10s
            timeout: 15000, // Transaction timeout: 15s
        });
        console.log("✅ Order created successfully:", result.id);
        return result;
    }
    /**
     * Get orders by store ID
     */
    async getOrdersByStoreId(storeId) {
        console.log(`📥 Service: Fetching orders for storeId: ${storeId}`);
        console.log(`🔍 StoreId type: ${typeof storeId}`);
        console.log(`🔍 StoreId length: ${storeId.length}`);
        console.log(`🔍 StoreId trimmed: "${storeId.trim()}"`);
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
        console.log(`🔍 Sample orders in database:`, allOrders);
        const orders = await prisma_1.default.order.findMany({
            where: { storeId },
            include: { items: true },
            orderBy: { createdAt: "desc" },
        });
        console.log(`✅ Found ${orders.length} orders for store: ${storeId}`);
        // Debug: If no orders found, try case-insensitive search
        if (orders.length === 0) {
            console.log(`⚠️ No orders found, trying case-insensitive search...`);
            const ordersInsensitive = await prisma_1.default.$queryRaw `
        SELECT id, "storeId", "customerName", total, status 
        FROM "Order" 
        WHERE LOWER("storeId") = LOWER(${storeId})
        LIMIT 5
      `;
            console.log(`🔍 Case-insensitive results:`, ordersInsensitive);
        }
        return orders;
    }
    /**
     * Get order by ID
     */
    async getOrderById(orderId) {
        console.log(`📥 Service: Fetching order with ID: ${orderId}`);
        const order = await prisma_1.default.order.findUnique({
            where: { id: orderId },
            include: { items: true },
        });
        if (!order) {
            throw new errorHandler_1.AppError("Order not found", 404);
        }
        console.log("✅ Order found:", order.id);
        return order;
    }
    /**
     * Update order status
     */
    async updateOrderStatus(orderId, status) {
        console.log(`📝 Service: Updating order ${orderId} to status: ${status}`);
        const order = await prisma_1.default.order.update({
            where: { id: orderId },
            data: { status },
            include: { items: true },
        });
        console.log("✅ Order status updated:", order.id);
        return order;
    }
    // ==========================================
    // CUSTOMER ORDER MANAGEMENT (NEW)
    // ==========================================
    /**
     * Get orders for a specific customer
     */
    async getMyOrders(customerId) {
        console.log(`📥 Service: Fetching orders for customerId: ${customerId}`);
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
        console.log(`✅ Found ${orders.length} orders for customer: ${customerId}`);
        return orders;
    }
    /**
     * Get order detail for a specific customer
     * Ensures customer can only access their own orders
     */
    async getMyOrderDetail(customerId, orderId) {
        console.log(`📥 Service: Fetching order ${orderId} for customerId: ${customerId}`);
        const order = await prisma_1.default.order.findFirst({
            where: {
                id: orderId,
                customerId: customerId, // ✅ Security: Only return if order belongs to customer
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
        console.log("✅ Order found:", order.id);
        return order;
    }
    /**
     * Cancel order (only if status is PENDING)
     */
    async cancelMyOrder(customerId, orderId) {
        console.log(`🚫 Service: Cancelling order ${orderId} for customerId: ${customerId}`);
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
        console.log("✅ Order cancelled:", updatedOrder.id);
        return updatedOrder;
    }
}
exports.OrderService = OrderService;
exports.default = new OrderService();
