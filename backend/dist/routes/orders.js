"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/orders.ts - Refactored to use OrderController
const express_1 = __importDefault(require("express"));
const OrderController_1 = __importDefault(require("../controllers/OrderController"));
const authMiddleware_1 = require("../middlewares/authMiddleware");
const optionalAuth_1 = require("../middlewares/optionalAuth");
const router = express_1.default.Router();
// ==========================================
// CUSTOMER ORDER ROUTES (Protected)
// ==========================================
// GET /api/orders/my-orders - Get my orders (requires authentication)
router.get("/my-orders", authMiddleware_1.authenticate, OrderController_1.default.getMyOrders);
// GET /api/orders/my-orders/:id - Get my order detail (requires authentication)
router.get("/my-orders/:id", authMiddleware_1.authenticate, OrderController_1.default.getMyOrderDetail);
// PUT /api/orders/my-orders/:id/cancel - Cancel my order (requires authentication)
router.put("/my-orders/:id/cancel", authMiddleware_1.authenticate, OrderController_1.default.cancelMyOrder);
// ==========================================
// GENERAL ORDER ROUTES
// ==========================================
// POST /api/orders - Create new order (optional auth - supports both logged-in and guest)
router.post("/", optionalAuth_1.optionalAuthenticate, OrderController_1.default.createOrder);
// GET /api/orders/pending-count - Get pending orders count for a store
router.get("/pending-count", OrderController_1.default.getPendingCount);
// GET /api/orders - Get orders by storeId
router.get("/", OrderController_1.default.getOrders);
// GET /api/orders/:id - Get order by ID
router.get("/:id", OrderController_1.default.getOrderById);
// PATCH /api/orders/:id/status - Update order status
router.patch("/:id/status", OrderController_1.default.updateOrderStatus);
exports.default = router;
