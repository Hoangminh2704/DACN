// src/routes/orders.ts - Refactored to use OrderController
import express from "express";
import OrderController from "../controllers/OrderController";
import { authenticate } from "../middlewares/authMiddleware";
import { optionalAuthenticate } from "../middlewares/optionalAuth";

const router = express.Router();

// ==========================================
// CUSTOMER ORDER ROUTES (Protected)
// ==========================================

// GET /api/orders/my-orders - Get my orders (requires authentication)
router.get("/my-orders", authenticate, OrderController.getMyOrders);

// GET /api/orders/my-orders/:id - Get my order detail (requires authentication)
router.get("/my-orders/:id", authenticate, OrderController.getMyOrderDetail);

// PUT /api/orders/my-orders/:id/cancel - Cancel my order (requires authentication)
router.put(
  "/my-orders/:id/cancel",
  authenticate,
  OrderController.cancelMyOrder
);

// ==========================================
// GENERAL ORDER ROUTES
// ==========================================

// POST /api/orders - Create new order (optional auth - supports both logged-in and guest)
router.post("/", optionalAuthenticate, OrderController.createOrder);

// GET /api/orders/pending-count - Get pending orders count for a store
router.get("/pending-count", OrderController.getPendingCount);

// GET /api/orders - Get orders by storeId
router.get("/", OrderController.getOrders);

// GET /api/orders/:id - Get order by ID
router.get("/:id", OrderController.getOrderById);

// PATCH /api/orders/:id/status - Update order status
router.patch("/:id/status", OrderController.updateOrderStatus);

export default router;
