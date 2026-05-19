jest.mock("../services/OrderService", () => ({
  __esModule: true,
  default: {
    createOrder: jest.fn(),
    getOrdersByStoreId: jest.fn(),
    getOrderById: jest.fn(),
    updateOrderStatus: jest.fn(),
    getMyOrders: jest.fn(),
    getMyOrderDetail: jest.fn(),
    cancelMyOrder: jest.fn(),
    getPendingOrdersCount: jest.fn(),
  },
}));

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    order: {
      findUnique: jest.fn(),
    },
    store: {
      findUnique: jest.fn(),
    },
  },
}));

const OrderController = require("./OrderController").default;
const OrderService = require("../services/OrderService").default;
const prismaMock = require("../utils/prisma").default;

const createMockRes = () => {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe("OrderController", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createOrder", () => {
    it("rejects missing storeId", async () => {
      const req: any = { body: { items: [{}] } };
      const res = createMockRes();

      await OrderController.createOrder(req, res, jest.fn());

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("rejects empty cart", async () => {
      const req: any = { body: { storeId: "store-1", items: [] } };
      const res = createMockRes();

      await OrderController.createOrder(req, res, jest.fn());

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("creates order with optional auth userId", async () => {
      (OrderService.createOrder as jest.Mock).mockResolvedValue({
        id: "ORD-1",
      });
      const req: any = {
        userId: "user-1",
        body: {
          customerName: "Alice",
          customerPhone: "0900000000",
          items: [{ id: 1, price: 100, quantity: 1 }],
          total: 100,
          storeId: "store-1",
        },
      };
      const res = createMockRes();

      await OrderController.createOrder(req, res, jest.fn());

      expect(OrderService.createOrder).toHaveBeenCalledWith(
        expect.objectContaining({ customerId: "user-1" }),
      );
      expect(res.status).toHaveBeenCalledWith(201);
    });
  });

  describe("tenant isolation and order access", () => {
    it("returns orders only for storeId", async () => {
      (OrderService.getOrdersByStoreId as jest.Mock).mockResolvedValue([
        { id: "o-1" },
      ]);
      const req: any = { query: { storeId: "store-1" } };
      const res = createMockRes();

      await OrderController.getOrders(req, res, jest.fn());

      expect(OrderService.getOrdersByStoreId).toHaveBeenCalledWith("store-1");
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: true, count: 1 }),
      );
    });

    it("returns 400 when storeId is missing for store-scoped endpoints", async () => {
      const req: any = { query: {} };
      const res = createMockRes();

      await OrderController.getOrders(req, res, jest.fn());
      expect(res.status).toHaveBeenCalledWith(400);

      const reqCount: any = { query: {} };
      const resCount = createMockRes();
      await OrderController.getPendingCount(reqCount, resCount, jest.fn());
      expect(resCount.status).toHaveBeenCalledWith(400);
    });

    it("returns only the authenticated customer's orders", async () => {
      (OrderService.getMyOrders as jest.Mock).mockResolvedValue([
        { id: "o-1" },
      ]);
      const req: any = { userId: "user-1" };
      const res = createMockRes();

      await OrderController.getMyOrders(req, res, jest.fn());

      expect(OrderService.getMyOrders).toHaveBeenCalledWith("user-1");
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ success: true, count: 1 }),
      );
    });

    it("blocks access to other customer's order detail at service boundary", async () => {
      (OrderService.getMyOrderDetail as jest.Mock).mockRejectedValue(
        new Error("Order not found or you don't have permission to access it"),
      );
      const req: any = { userId: "user-1", params: { id: "order-2" } };
      const res = createMockRes();
      const next = jest.fn();

      await OrderController.getMyOrderDetail(req, res, next);
      await Promise.resolve();
      expect(OrderService.getMyOrderDetail).toHaveBeenCalledWith(
        "user-1",
        "order-2",
      );
      expect(next).toHaveBeenCalledWith(expect.any(Error));
    });
  });

  describe("status and cancellation", () => {
    it("rejects invalid status values", async () => {
      const req: any = { params: { id: "order-1" }, body: { status: "DONE" } };
      const res = createMockRes();

      await OrderController.updateOrderStatus(req, res, jest.fn());

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("updates order status", async () => {
      (OrderService.updateOrderStatus as jest.Mock).mockResolvedValue({
        id: "order-1",
        status: "CONFIRMED",
      });
      (prismaMock.order.findUnique as jest.Mock).mockResolvedValue({
        id: "order-1",
        storeId: "store-1",
      });
      (prismaMock.store.findUnique as jest.Mock).mockResolvedValue({
        ownerId: "user-1",
      });
      const req: any = {
        userId: "user-1",
        params: { id: "order-1" },
        body: { status: "CONFIRMED" },
      };
      const res = createMockRes();

      await OrderController.updateOrderStatus(req, res, jest.fn());
      await new Promise(setImmediate);

      expect(OrderService.updateOrderStatus).toHaveBeenCalledWith(
        "order-1",
        "CONFIRMED",
      );
      expect(res.json).toHaveBeenCalledWith({
        id: "order-1",
        status: "CONFIRMED",
      });
    });

    it("cancels my order", async () => {
      (OrderService.cancelMyOrder as jest.Mock).mockResolvedValue({
        id: "order-1",
        status: "CANCELLED",
      });
      const req: any = { userId: "user-1", params: { id: "order-1" } };
      const res = createMockRes();

      await OrderController.cancelMyOrder(req, res, jest.fn());

      expect(OrderService.cancelMyOrder).toHaveBeenCalledWith(
        "user-1",
        "order-1",
      );
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: "Order cancelled successfully",
        }),
      );
    });
  });
});
