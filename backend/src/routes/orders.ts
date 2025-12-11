// src/routes/orders.ts - Refactored to use OrderController
import express from "express";
import OrderController from "../controllers/OrderController";

const router = express.Router();

// ===== ORDER ROUTES =====

// POST /api/orders - Create new order
router.post("/", OrderController.createOrder);

// GET /api/orders - Get orders by storeId
router.get("/", OrderController.getOrders);

// GET /api/orders/:id - Get order by ID
router.get("/:id", OrderController.getOrderById);

// PATCH /api/orders/:id/status - Update order status
router.patch("/:id/status", OrderController.updateOrderStatus);

export default router;
