// src/controllers/OrderController.ts
import { Request, Response } from "express";
import { catchAsync } from "../utils/catchAsync";
import OrderService from "../services/OrderService";
import prisma from "../utils/prisma";

export class OrderController {
  /**
   * POST /api/orders
   * Create new order
   * Can be called with or without authentication
   */
  createOrder = catchAsync(async (req: Request, res: Response) => {
    const {
      customerName,
      customerPhone,
      customerEmail,
      address,
      items,
      total,
      storeId,
    } = req.body;

    // Try to get userId from token (if authenticated)
    const userId = (req as any).userId || null;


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

    const newOrder = await OrderService.createOrder({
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
   * Get orders by store ID (merchant — ownership verified by middleware)
   */
  getOrders = catchAsync(async (req: Request, res: Response) => {
    const { storeId } = req.query;

    if (!storeId) {
      return res.status(400).json({
        error: "Missing required parameter: storeId",
      });
    }

    const orders = await OrderService.getOrdersByStoreId(String(storeId));

    res.json({
      success: true,
      count: orders.length,
      orders: orders,
    });
  });

  /**
   * GET /api/orders/:id
   * Get order by ID (merchant — must own the store)
   */
  getOrderById = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = (req as any).userId;

    // Load order and verify the requesting user owns the store
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    const store = await prisma.store.findUnique({
      where: { id: order.storeId },
      select: { ownerId: true },
    });
    if (!store || store.ownerId !== userId) {
      return res.status(403).json({ error: "Forbidden" });
    }

    res.json(order);
  });

  /**
   * PATCH /api/orders/:id/status
   * Update order status (merchant — must own the store)
   */
  updateOrderStatus = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { status } = req.body;
    const userId = (req as any).userId;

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

    // Verify ownership before updating
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    const store = await prisma.store.findUnique({
      where: { id: order.storeId },
      select: { ownerId: true },
    });
    if (!store || store.ownerId !== userId) {
      return res.status(403).json({ error: "Forbidden — you do not own this store" });
    }

    const updatedOrder = await OrderService.updateOrderStatus(id, status);

    res.json(updatedOrder);
  });

  // ==========================================
  // CUSTOMER ORDER MANAGEMENT (NEW)
  // ==========================================

  /**
   * GET /api/orders/my-orders
   * Get all orders for logged-in customer
   */
  getMyOrders = catchAsync(async (req: Request, res: Response) => {
    // userId is attached by authenticate middleware
    const userId = (req as any).userId;

    const orders = await OrderService.getMyOrders(userId);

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
  getMyOrderDetail = catchAsync(async (req: Request, res: Response) => {
    const userId = (req as any).userId;
    const { id } = req.params;

    const order = await OrderService.getMyOrderDetail(userId, id);

    res.json({
      success: true,
      order: order,
    });
  });

  /**
   * PUT /api/orders/my-orders/:id/cancel
   * Cancel order (only if PENDING)
   */
  cancelMyOrder = catchAsync(async (req: Request, res: Response) => {
    const userId = (req as any).userId;
    const { id } = req.params;

    const cancelledOrder = await OrderService.cancelMyOrder(userId, id);

    res.json({
      success: true,
      message: "Order cancelled successfully",
      order: cancelledOrder,
    });
  });

  /**
   * GET /api/orders/pending-count
   * Get count of pending orders for the authenticated user's store.
   * Route is protected by authenticate + ownershipGuard middleware,
   * so storeId is already verified to belong to the caller.
   */
  getPendingCount = catchAsync(async (req: Request, res: Response) => {
    // ownershipGuard verified the user owns this store and attached it here
    const storeId = (req as any).verifiedStoreId;

    if (!storeId) {
      return res.status(400).json({
        success: false,
        error: "Missing storeId — ownership not verified",
      });
    }

    const count = await OrderService.getPendingOrdersCount(storeId);

    res.json({
      success: true,
      count: count,
    });
  });
}

export default new OrderController();
