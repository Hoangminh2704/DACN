// src/controllers/OrderController.ts
import { Request, Response } from "express";
import { catchAsync } from "../utils/catchAsync";
import OrderService from "../services/OrderService";

export class OrderController {
  /**
   * POST /api/orders
   * Create new order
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

    console.log(`📦 Controller: Creating order for storeId: ${storeId}`);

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

    res.json(orders);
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
}

export default new OrderController();
