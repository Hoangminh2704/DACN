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
     * Create new order with transaction
     */
    async createOrder(data) {
        const { customerName, customerPhone, customerEmail, address, items, total, storeId, } = data;
        console.log(`📦 Service: Creating order for storeId: ${storeId}`);
        // Validate store exists
        const store = await prisma_1.default.store.findUnique({
            where: { id: storeId },
        });
        if (!store) {
            throw new errorHandler_1.AppError("Store not found", 404);
        }
        // Create order with items in transaction
        const result = await prisma_1.default.$transaction(async (tx) => {
            // Create order
            const newOrder = await tx.order.create({
                data: {
                    id: this.generateOrderId(),
                    customerName,
                    customerPhone,
                    customerEmail: customerEmail || "",
                    total: Number(total),
                    status: "PENDING",
                    storeId: storeId,
                    items: {
                        create: items.map((item) => ({
                            productId: item.id ? Number(item.id) : null,
                            productName: item.productName || item.name || "Unknown Product",
                            price: Number(item.price),
                            quantity: Number(item.quantity),
                            selectedColor: item.color || "",
                            selectedSize: item.size || "",
                        })),
                    },
                },
                include: {
                    items: true,
                },
            });
            // Update product stock
            for (const item of items) {
                if (item.id) {
                    await tx.product.update({
                        where: { id: Number(item.id) },
                        data: { quantity: { decrement: Number(item.quantity) } },
                    });
                }
            }
            return newOrder;
        });
        console.log("✅ Order created successfully:", result.id);
        return result;
    }
    /**
     * Get orders by store ID
     */
    async getOrdersByStoreId(storeId) {
        console.log(`📥 Service: Fetching orders for storeId: ${storeId}`);
        const orders = await prisma_1.default.order.findMany({
            where: { storeId },
            include: { items: true },
            orderBy: { createdAt: "desc" },
        });
        console.log(`✅ Found ${orders.length} orders for store: ${storeId}`);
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
}
exports.OrderService = OrderService;
exports.default = new OrderService();
