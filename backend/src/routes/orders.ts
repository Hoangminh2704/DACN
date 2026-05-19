// src/routes/orders.ts
import express from "express";
import OrderController from "../controllers/OrderController";
import { authenticate } from "../middlewares/authMiddleware";
import { ownershipGuard } from "../middlewares/ownershipGuard";

const router = express.Router();

// ==========================================
// CUSTOMER ORDER ROUTES (Protected — customer only)
// ==========================================

// GET /api/orders/my-orders
router.get("/my-orders", authenticate, OrderController.getMyOrders);

// GET /api/orders/my-orders/:id
router.get("/my-orders/:id", authenticate, OrderController.getMyOrderDetail);

// PUT /api/orders/my-orders/:id/cancel
router.put("/my-orders/:id/cancel", authenticate, OrderController.cancelMyOrder);

// ==========================================
// MERCHANT ORDER ROUTES (Protected — store owner only)
// ==========================================

// GET /api/orders - Get orders by storeId (merchant reads their own store's orders)
router.get("/", authenticate, ownershipGuard(), OrderController.getOrders);

// GET /api/orders/:id - Get order by ID (merchant only)
router.get("/:id", authenticate, OrderController.getOrderById);

// PATCH /api/orders/:id/status - Update order status (merchant only)
router.patch("/:id/status", authenticate, ownershipGuard(), OrderController.updateOrderStatus);

// ==========================================
// PUBLIC ROUTES
// ==========================================

// POST /api/orders - Create new order (guest or logged-in customer)
router.post("/", OrderController.createOrder);

// GET /api/orders/pending-count - Get pending orders count (auth + tenant-isolated)
router.get("/pending-count", authenticate, ownershipGuard(), OrderController.getPendingCount);

export default router;
