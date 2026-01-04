// src/controllers/OrderController.ts
import { Request, Response } from "express";
import { catchAsync } from "../utils/catchAsync";
import OrderService from "../services/OrderService";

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

    console.log(`📦 Controller: Creating order for storeId: ${storeId}`);
    if (userId) {
      console.log(`👤 Authenticated user: ${userId}`);
    } else {
      console.log(`👤 Guest checkout`);
    }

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
      customerId: userId, // ✅ Pass customerId if authenticated
    });

    res.status(201).json(newOrder);
  });

  /**
   * GET /api/orders
   * Get orders by store ID
   */
  getOrders = catchAsync(async (req: Request, res: Response) => {
    const { storeId } = req.query;

    if (!storeId) {
      return res.status(400).json({
        error: "Missing required parameter: storeId",
      });
    }

    const orders = await OrderService.getOrdersByStoreId(String(storeId));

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
  getOrderById = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;

    const order = await OrderService.getOrderById(id);

    res.json(order);
  });

  /**
   * PATCH /api/orders/:id/status
   * Update order status
   */
  updateOrderStatus = catchAsync(async (req: Request, res: Response) => {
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

    console.log(`📥 Controller: Fetching orders for customerId: ${userId}`);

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

    console.log(
      `📥 Controller: Fetching order ${id} for customerId: ${userId}`
    );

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

    console.log(
      `🚫 Controller: Cancelling order ${id} for customerId: ${userId}`
    );

    const cancelledOrder = await OrderService.cancelMyOrder(userId, id);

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
  getPendingCount = catchAsync(async (req: Request, res: Response) => {
    const { storeId } = req.query;

    if (!storeId) {
      return res.status(400).json({
        error: "Missing required parameter: storeId",
      });
    }

    const count = await OrderService.getPendingOrdersCount(String(storeId));

    res.json({
      success: true,
      count: count,
    });
  });
}

export default new OrderController();
