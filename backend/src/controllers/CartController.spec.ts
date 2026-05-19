import { CartController } from "./CartController";
import { CartService } from "../services/CartService";

jest.mock("../services/CartService", () => ({
  CartService: {
    getCartByStore: jest.fn(),
    getFullCart: jest.fn(),
    addToCart: jest.fn(),
    syncLocalCart: jest.fn(),
    updateItemQuantity: jest.fn(),
    removeItem: jest.fn(),
    clearCart: jest.fn(),
    clearCartByStore: jest.fn(),
    getCartCountByStore: jest.fn(),
  },
}));

const createMockRes = () => {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe("CartController", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getCart", () => {
    it("returns 401 when user is missing", async () => {
      const req: any = { userId: undefined, query: { storeId: "store-1" } };
      const res = createMockRes();

      await CartController.getCart(req, res, jest.fn());

      expect(res.status).toHaveBeenCalledWith(401);
    });

    it("returns 400 when storeId is missing", async () => {
      const req: any = { userId: "user-1", query: {} };
      const res = createMockRes();

      await CartController.getCart(req, res, jest.fn());

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("returns empty cart when service returns null", async () => {
      (CartService.getCartByStore as jest.Mock).mockResolvedValue(null);
      const req: any = { userId: "user-1", query: { storeId: "store-1" } };
      const res = createMockRes();

      await CartController.getCart(req, res, jest.fn());

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({ itemCount: 0, total: 0 }),
        }),
      );
    });

    it("returns cart with total", async () => {
      (CartService.getCartByStore as jest.Mock).mockResolvedValue({
        id: "cart-1",
        items: [
          { quantity: 2, product: { price: 100 } },
          { quantity: 1, product: { price: 50 } },
        ],
      });
      const req: any = { userId: "user-1", query: { storeId: "store-1" } };
      const res = createMockRes();

      await CartController.getCart(req, res, jest.fn());

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({ itemCount: 2, total: 250 }),
        }),
      );
    });
  });

  describe("addToCart", () => {
    it("validates input", async () => {
      const req: any = { userId: "user-1", body: { quantity: 1 } };
      const res = createMockRes();

      await CartController.addToCart(req, res, jest.fn());

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("rejects quantity less than 1", async () => {
      const req: any = {
        userId: "user-1",
        body: { productId: 1, quantity: 0 },
      };
      const res = createMockRes();

      await CartController.addToCart(req, res, jest.fn());

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("adds an item successfully", async () => {
      (CartService.addToCart as jest.Mock).mockResolvedValue({ id: "item-1" });
      const req: any = {
        userId: "user-1",
        body: { productId: 1, quantity: 2 },
      };
      const res = createMockRes();

      await CartController.addToCart(req, res, jest.fn());

      expect(CartService.addToCart).toHaveBeenCalledWith("user-1", 1, 2, {
        selectedColor: undefined,
        selectedSize: undefined,
      });
      expect(res.status).toHaveBeenCalledWith(201);
    });
  });

  describe("sync/update/remove/clear/count", () => {
    it("validates sync payload", async () => {
      const req: any = { userId: "user-1", body: { items: [] } };
      const res = createMockRes();

      await CartController.syncCart(req, res, jest.fn());

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("syncs local cart", async () => {
      (CartService.syncLocalCart as jest.Mock).mockResolvedValue({
        added: [{ id: "a" }],
        updated: [{ id: "u" }],
        failed: [],
      });
      const req: any = {
        userId: "user-1",
        body: { items: [{ productId: 1, quantity: 1 }] },
      };
      const res = createMockRes();

      await CartController.syncCart(req, res, jest.fn());

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({
            summary: { added: 1, updated: 1, failed: 0 },
          }),
        }),
      );
    });

    it("updates quantity", async () => {
      (CartService.updateItemQuantity as jest.Mock).mockResolvedValue({
        id: "item-1",
      });
      const req: any = {
        userId: "user-1",
        params: { itemId: "item-1" },
        body: { quantity: 3 },
      };
      const res = createMockRes();

      await CartController.updateQuantity(req, res, jest.fn());

      expect(res.status).not.toHaveBeenCalledWith(400);
      expect(CartService.updateItemQuantity).toHaveBeenCalledWith(
        "item-1",
        3,
        "user-1",
      );
    });

    it("removes item", async () => {
      (CartService.removeItem as jest.Mock).mockResolvedValue({ id: "item-1" });
      const req: any = { userId: "user-1", params: { itemId: "item-1" } };
      const res = createMockRes();

      await CartController.removeItem(req, res, jest.fn());

      expect(CartService.removeItem).toHaveBeenCalledWith("item-1", "user-1");
    });

    it("clears cart", async () => {
      (CartService.clearCart as jest.Mock).mockResolvedValue({ deleted: 4 });
      const req: any = { userId: "user-1" };
      const res = createMockRes();

      await CartController.clearCart(req, res, jest.fn());

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({ deletedCount: 4 }),
        }),
      );
    });

    it("clears cart by store", async () => {
      (CartService.clearCartByStore as jest.Mock).mockResolvedValue({
        deleted: 2,
      });
      const req: any = { userId: "user-1", params: { storeId: "store-1" } };
      const res = createMockRes();

      await CartController.clearCartByStore(req, res, jest.fn());

      expect(CartService.clearCartByStore).toHaveBeenCalledWith(
        "user-1",
        "store-1",
      );
    });

    it("returns count by store", async () => {
      (CartService.getCartCountByStore as jest.Mock).mockResolvedValue(7);
      const req: any = { userId: "user-1", query: { storeId: "store-1" } };
      const res = createMockRes();

      await CartController.getCartCount(req, res, jest.fn());

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          data: expect.objectContaining({ count: 7, storeId: "store-1" }),
        }),
      );
    });
  });
});
