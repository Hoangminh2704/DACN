// src/services/OrderService.ts
import prisma from "../utils/prisma";
import { AppError } from "../middlewares/errorHandler";

interface OrderItem {
  id: number;
  productName?: string;
  name?: string;
  price: number;
  quantity: number;
  color?: string;
  size?: string;
}

interface CreateOrderData {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  address?: string;
  items: OrderItem[];
  total: number;
  storeId: string;
  customerId?: string; // ✅ NEW: Optional customerId for logged-in users
}

export class OrderService {
  /**
   * Generate unique order ID
   */
  private generateOrderId(): string {
    return `ORD-${Date.now()}`;
  }

  /**
   * Create new order with transaction
   */
  async createOrder(data: CreateOrderData) {
    const {
      customerName,
      customerPhone,
      customerEmail,
      address,
      items,
      total,
      storeId,
      customerId, // ✅ NEW: Get customerId from data
    } = data;

    console.log(`📦 Service: Creating order for storeId: ${storeId}`);
    if (customerId) {
      console.log(`👤 Customer ID: ${customerId} (Logged-in user)`);
    } else {
      console.log(`👤 Guest checkout (No customer ID)`);
    }

    // Validate store exists
    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!store) {
      throw new AppError("Store not found", 404);
    }

    // Create order with items in transaction
    const result = await prisma.$transaction(
      async (tx) => {
        // Create order
        const newOrder = await tx.order.create({
          data: {
            id: this.generateOrderId(),
            customerName,
            customerPhone,
            customerEmail: customerEmail || "",
            address: address || "", // ✅ NEW: Save shipping address
            total: Number(total),
            status: "PENDING",
            storeId: storeId,
            customerId: customerId || null, // ✅ NEW: Link to user if logged in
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

        // Update product stock in parallel for better performance
        const stockUpdates = items
          .filter((item) => item.id)
          .map((item) =>
            tx.product.update({
              where: { id: Number(item.id) },
              data: { quantity: { decrement: Number(item.quantity) } },
            })
          );

        await Promise.all(stockUpdates);

        return newOrder;
      },
      {
        maxWait: 10000, // Tăng thời gian chờ tối đa lên 10s
        timeout: 15000, // Tăng timeout lên 15s
      }
    );

    console.log("✅ Order created successfully:", result.id);
    return result;
  }

  /**
   * Get orders by store ID
   */
  async getOrdersByStoreId(storeId: string) {
    console.log(`📥 Service: Fetching orders for storeId: ${storeId}`);

    const orders = await prisma.order.findMany({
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
  async getOrderById(orderId: string) {
    console.log(`📥 Service: Fetching order with ID: ${orderId}`);

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw new AppError("Order not found", 404);
    }

    console.log("✅ Order found:", order.id);
    return order;
  }

  /**
   * Update order status
   */
  async updateOrderStatus(
    orderId: string,
    status: "PENDING" | "CONFIRMED" | "SHIPPING" | "COMPLETED" | "CANCELLED"
  ) {
    console.log(`📝 Service: Updating order ${orderId} to status: ${status}`);

    const order = await prisma.order.update({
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
  async getMyOrders(customerId: string) {
    console.log(`📥 Service: Fetching orders for customerId: ${customerId}`);

    const orders = await prisma.order.findMany({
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
  async getMyOrderDetail(customerId: string, orderId: string) {
    console.log(
      `📥 Service: Fetching order ${orderId} for customerId: ${customerId}`
    );

    const order = await prisma.order.findFirst({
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
      throw new AppError(
        "Order not found or you don't have permission to access it",
        404
      );
    }

    console.log("✅ Order found:", order.id);
    return order;
  }

  /**
   * Cancel order (only if status is PENDING)
   */
  async cancelMyOrder(customerId: string, orderId: string) {
    console.log(
      `🚫 Service: Cancelling order ${orderId} for customerId: ${customerId}`
    );

    // Check if order exists and belongs to customer
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        customerId: customerId,
      },
    });

    if (!order) {
      throw new AppError(
        "Order not found or you don't have permission to cancel it",
        404
      );
    }

    // Check if order can be cancelled
    if (order.status !== "PENDING") {
      throw new AppError(
        `Cannot cancel order with status: ${order.status}. Only PENDING orders can be cancelled.`,
        400
      );
    }

    // Update order status to CANCELLED
    const updatedOrder = await prisma.order.update({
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

export default new OrderService();
