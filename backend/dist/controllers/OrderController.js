"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrderController = void 0;
const catchAsync_1 = require("../utils/catchAsync");
const OrderService_1 = __importDefault(require("../services/OrderService"));
class OrderController {
    constructor() {
        /**
         * POST /api/orders
         * Create new order
         * Can be called with or without authentication
         */
        this.createOrder = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { customerName, customerPhone, customerEmail, address, items, total, storeId, } = req.body;
            // Try to get userId from token (if authenticated)
            const userId = req.userId || null;
            // Validation
            if (!storeId) {
                return res.status(400).json({ error: "Missing required field: storeId" });
            }
            if (!items || items.length === 0) {
                return res.status(400).json({ error: "Cart is empty" });
            }
            if (!customerName || !customerPhone) {
                return res.status(400).json({
                    error: "Missing required fields: customerName, customerPhone",
                });
            }
            const newOrder = await OrderService_1.default.createOrder({
                customerName,
                customerPhone,
                customerEmail,
                address,
                items,
                total,
                storeId,
                customerId: userId,
            });
            res.status(201).json(newOrder);
        });
        /**
         * GET /api/orders
         * Get orders by store ID
         */
        this.getOrders = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { storeId } = req.query;
            if (!storeId) {
                return res.status(400).json({
                    error: "Missing required parameter: storeId",
                });
            }
            const orders = await OrderService_1.default.getOrdersByStoreId(String(storeId));
            // Return consistent response format for admin
            res.json({
                success: true,
                count: orders.length,
                orders: orders,
            });
        });
        /**
         * GET /api/orders/:id
         * Get order by ID
         */
        this.getOrderById = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { id } = req.params;
            const order = await OrderService_1.default.getOrderById(id);
            res.json(order);
        });
        /**
         * PATCH /api/orders/:id/status
         * Update order status
         */
        this.updateOrderStatus = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { id } = req.params;
            const { status } = req.body;
            if (!status) {
                return res.status(400).json({ error: "Missing required field: status" });
            }
            const validStatuses = [
                "PENDING",
                "CONFIRMED",
                "SHIPPING",
                "COMPLETED",
                "CANCELLED",
            ];
            if (!validStatuses.includes(status)) {
                return res.status(400).json({
                    error: `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
                });
            }
            const updatedOrder = await OrderService_1.default.updateOrderStatus(id, status);
            res.json(updatedOrder);
        });
        // ==========================================
        // CUSTOMER ORDER MANAGEMENT (NEW)
        // ==========================================
        /**
         * GET /api/orders/my-orders
         * Get all orders for logged-in customer
         */
        this.getMyOrders = (0, catchAsync_1.catchAsync)(async (req, res) => {
            // userId is attached by authenticate middleware
            const userId = req.userId;
            const orders = await OrderService_1.default.getMyOrders(userId);
            res.json({
                success: true,
                count: orders.length,
                orders: orders,
            });
        });
        /**
         * GET /api/orders/my-orders/:id
         * Get order detail for logged-in customer
         */
        this.getMyOrderDetail = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const userId = req.userId;
            const { id } = req.params;
            const order = await OrderService_1.default.getMyOrderDetail(userId, id);
            res.json({
                success: true,
                order: order,
            });
        });
        /**
         * PUT /api/orders/my-orders/:id/cancel
         * Cancel order (only if PENDING)
         */
        this.cancelMyOrder = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const userId = req.userId;
            const { id } = req.params;
            const cancelledOrder = await OrderService_1.default.cancelMyOrder(userId, id);
            res.json({
                success: true,
                message: "Order cancelled successfully",
                order: cancelledOrder,
            });
        });
        /**
         * GET /api/orders/pending-count
         * Get count of pending orders for a store
         */
        this.getPendingCount = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { storeId } = req.query;
            if (!storeId) {
                return res.status(400).json({
                    error: "Missing required parameter: storeId",
                });
            }
            const count = await OrderService_1.default.getPendingOrdersCount(String(storeId));
            res.json({
                success: true,
                count: count,
            });
        });
    }
}
exports.OrderController = OrderController;
exports.default = new OrderController();
