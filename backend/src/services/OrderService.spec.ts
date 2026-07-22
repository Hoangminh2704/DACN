import prisma from "../utils/prisma";
import OrderService from "./OrderService";
import { AppError } from "../middlewares/errorHandler";

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    store: {
      findUnique: jest.fn(),
    },
    order: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
    },
    product: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    cart: {
      findUnique: jest.fn(),
    },
    cartItem: {
      deleteMany: jest.fn(),
    },
    $transaction: jest.fn(),
    $queryRaw: jest.fn(),
  },
}));

describe("OrderService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2026-05-11T00:00:00.000Z"));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("throws when store is missing for createOrder", async () => {
    (prisma.store.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(
      OrderService.createOrder({
        customerName: "Alice",
        customerPhone: "0900000000",
        items: [{ id: 1, price: 100, quantity: 1 }],
        total: 100,
        storeId: "store-missing",
      }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it("creates a simple-product order and clears customer cart", async () => {
    (prisma.store.findUnique as jest.Mock).mockResolvedValue({ id: "store-1" });

    const tx = {
      product: {
        findUnique: jest.fn().mockResolvedValue({
          id: 1,
          productName: "Phone",
          quantity: 5,
          variants: null,
          stockStatus: "IN_STOCK",
        }),
        update: jest.fn().mockResolvedValue({ id: 1 }),
      },
      order: {
        create: jest.fn().mockResolvedValue({
          id: "ORD-1715385600000",
          items: [{ id: "item-1" }],
        }),
      },
      cart: {
        findUnique: jest.fn().mockResolvedValue({ id: "cart-1" }),
      },
      cartItem: {
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };

    (prisma.$transaction as jest.Mock).mockImplementation(
      async (callback: any) => callback(tx),
    );

    const result = await OrderService.createOrder({
      customerName: "Alice",
      customerPhone: "0900000000",
      customerEmail: "alice@example.com",
      address: "HCMC",
      items: [{ id: 1, productName: "Phone", price: 100, quantity: 2 }],
      total: 200,
      storeId: "store-1",
      customerId: "user-1",
    });

    expect(result.id).toBe("ORD-1715385600000");
    expect(tx.product.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: {
        quantity: { decrement: 2 },
        stockStatus: "IN_STOCK",
      },
    });
    expect(tx.cartItem.deleteMany).toHaveBeenCalledWith({
      where: { cartId: "cart-1" },
    });
  });

  it("creates a variant-product order and updates variant stock", async () => {
    (prisma.store.findUnique as jest.Mock).mockResolvedValue({ id: "store-1" });

    const tx = {
      product: {
        findUnique: jest.fn().mockResolvedValue({
          id: 2,
          productName: "T-Shirt",
          quantity: 8,
          variants: [
            { tier1: "Black", tier2: "M", stock: 4 },
            { tier1: "Black", tier2: "L", stock: 4 },
          ],
          stockStatus: "IN_STOCK",
        }),
        update: jest.fn().mockResolvedValue({ id: 2 }),
      },
      order: {
        create: jest
          .fn()
          .mockResolvedValue({ id: "ORD-1715385600000", items: [] }),
      },
      cart: {
        findUnique: jest.fn(),
      },
      cartItem: {
        deleteMany: jest.fn(),
      },
    };

    (prisma.$transaction as jest.Mock).mockImplementation(
      async (callback: any) => callback(tx),
    );

    const result = await OrderService.createOrder({
      customerName: "Alice",
      customerPhone: "0900000000",
      items: [
        {
          id: 2,
          productName: "T-Shirt",
          price: 200,
          quantity: 2,
          color: "Black",
          size: "M",
        },
      ],
      total: 400,
      storeId: "store-1",
    });

    expect(result.id).toBe("ORD-1715385600000");
    expect(tx.product.update).toHaveBeenCalledWith({
      where: { id: 2 },
      data: {
        variants: [
          { tier1: "Black", tier2: "M", stock: 2 },
          { tier1: "Black", tier2: "L", stock: 4 },
        ],
        quantity: 6,
        stockStatus: "IN_STOCK",
      },
    });
  });

  it("throws when a product belongs to another store through getOrdersByStoreId isolation", async () => {
    (prisma.order.findMany as jest.Mock)
      .mockResolvedValueOnce([{ id: "o-debug", storeId: "store-a" }])
      .mockResolvedValueOnce([{ id: "o-1", storeId: "store-a" }]);

    const orders = await OrderService.getOrdersByStoreId("store-a");

    expect(orders).toEqual([{ id: "o-1", storeId: "store-a" }]);
    expect(prisma.order.findMany).toHaveBeenNthCalledWith(2, {
      where: { storeId: "store-a" },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });
  });

  it("returns pending order count for store isolation", async () => {
    (prisma.order.count as jest.Mock).mockResolvedValue(3);

    await expect(OrderService.getPendingOrdersCount("store-1")).resolves.toBe(
      3,
    );
    expect(prisma.order.count).toHaveBeenCalledWith({
      where: { storeId: "store-1", status: "PENDING" },
    });
  });

  it("returns my orders only for the customer", async () => {
    (prisma.order.findMany as jest.Mock).mockResolvedValue([
      { id: "o-1", customerId: "user-1" },
    ]);

    const orders = await OrderService.getMyOrders("user-1");

    expect(orders).toEqual([{ id: "o-1", customerId: "user-1" }]);
    expect(prisma.order.findMany).toHaveBeenCalledWith({
      where: { customerId: "user-1" },
      include: expect.any(Object),
      orderBy: { createdAt: "desc" },
    });
  });

  it("blocks access to another customer's order detail", async () => {
    (prisma.order.findFirst as jest.Mock).mockResolvedValue(null);

    await expect(
      OrderService.getMyOrderDetail("user-1", "order-2"),
    ).rejects.toThrow(
      "Order not found or you don't have permission to access it",
    );
  });

  it("cancels only pending orders that belong to the customer", async () => {
    (prisma.order.findFirst as jest.Mock).mockResolvedValue({
      id: "order-1",
      customerId: "user-1",
      status: "PENDING",
    });
    (prisma.order.update as jest.Mock).mockResolvedValue({
      id: "order-1",
      status: "CANCELLED",
    });

    const result = await OrderService.cancelMyOrder("user-1", "order-1");

    expect(result.status).toBe("CANCELLED");
    expect(prisma.order.update).toHaveBeenCalledWith({
      where: { id: "order-1" },
      data: { status: "CANCELLED" },
      include: expect.any(Object),
    });
  });

  it("rejects cancel for non-pending orders", async () => {
    (prisma.order.findFirst as jest.Mock).mockResolvedValue({
      id: "order-1",
      customerId: "user-1",
      status: "SHIPPING",
    });

    await expect(
      OrderService.cancelMyOrder("user-1", "order-1"),
    ).rejects.toThrow("Only PENDING orders can be cancelled.");
  });
});
