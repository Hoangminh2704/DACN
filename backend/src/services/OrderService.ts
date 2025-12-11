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
    } = data;

    console.log(`📦 Service: Creating order for storeId: ${storeId}`);

    // Validate store exists
    const store = await prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!store) {
      throw new AppError("Store not found", 404);
    }

    // Create order with items in transaction
    const result = await prisma.$transaction(async (tx) => {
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
}

export default new OrderService();
