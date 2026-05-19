import prisma from "../utils/prisma";
import { CartService } from "./CartService";

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    product: {
      findUnique: jest.fn(),
    },
    cart: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    cartItem: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

describe("CartService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("addToCart", () => {
    it("throws when product does not exist", async () => {
      (prisma.product.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(CartService.addToCart("user-1", 1, 1)).rejects.toThrow(
        "Product not found",
      );
    });

    it("throws when requested quantity exceeds stock", async () => {
      (prisma.product.findUnique as jest.Mock).mockResolvedValue({
        quantity: 2,
        productName: "Phone",
        storeId: "store-1",
      });

      await expect(CartService.addToCart("user-1", 1, 3)).rejects.toThrow(
        "Insufficient stock. Only 2 items available",
      );
    });

    it("creates cart when missing and adds a new item", async () => {
      (prisma.product.findUnique as jest.Mock).mockResolvedValue({
        quantity: 10,
        productName: "Phone",
        storeId: "store-1",
      });
      (prisma.cart.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.cart.create as jest.Mock).mockResolvedValue({ id: "cart-1" });
      (prisma.cartItem.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.cartItem.create as jest.Mock).mockResolvedValue({
        id: "item-1",
        productId: 1,
        quantity: 2,
      });

      const result = await CartService.addToCart("user-1", 1, 2, {
        selectedColor: "Black",
        selectedSize: "L",
      });

      expect(result.id).toBe("item-1");
      expect(prisma.cart.create).toHaveBeenCalled();
      expect(prisma.cartItem.create).toHaveBeenCalledWith({
        data: {
          cartId: "cart-1",
          productId: 1,
          quantity: 2,
          selectedColor: "Black",
          selectedSize: "L",
        },
        include: expect.any(Object),
      });
    });

    it("updates existing item when options match", async () => {
      (prisma.product.findUnique as jest.Mock).mockResolvedValue({
        quantity: 10,
        productName: "Phone",
        storeId: "store-1",
      });
      (prisma.cart.findUnique as jest.Mock).mockResolvedValue({ id: "cart-1" });
      (prisma.cartItem.findFirst as jest.Mock).mockResolvedValue({
        id: "item-1",
        quantity: 2,
      });
      (prisma.cartItem.update as jest.Mock).mockResolvedValue({
        id: "item-1",
        quantity: 4,
      });

      const result = await CartService.addToCart("user-1", 1, 2, {
        selectedColor: "Black",
        selectedSize: "L",
      });

      expect(result.quantity).toBe(4);
      expect(prisma.cartItem.update).toHaveBeenCalledWith({
        where: { id: "item-1" },
        data: { quantity: 4 },
        include: expect.any(Object),
      });
    });

    it("throws when merged quantity exceeds stock", async () => {
      (prisma.product.findUnique as jest.Mock).mockResolvedValue({
        quantity: 4,
        productName: "Phone",
        storeId: "store-1",
      });
      (prisma.cart.findUnique as jest.Mock).mockResolvedValue({ id: "cart-1" });
      (prisma.cartItem.findFirst as jest.Mock).mockResolvedValue({
        id: "item-1",
        quantity: 3,
      });

      await expect(CartService.addToCart("user-1", 1, 2)).rejects.toThrow(
        "Cannot add 2 more items. Stock limit: 4, current in cart: 3",
      );
    });
  });

  describe("getCartByStore and getFullCart", () => {
    it("returns filtered items for a store", async () => {
      (prisma.cart.findUnique as jest.Mock).mockResolvedValue({
        id: "cart-1",
        userId: "user-1",
        items: [{ id: "item-1" }],
      });

      const result = await CartService.getCartByStore("user-1", "store-1");

      expect(result?.items).toHaveLength(1);
      expect(prisma.cart.findUnique).toHaveBeenCalledWith({
        where: { userId: "user-1" },
        include: expect.any(Object),
      });
    });

    it("scopes cart items to the requested store", async () => {
      (prisma.cart.findUnique as jest.Mock).mockResolvedValue({
        id: "cart-1",
        userId: "user-1",
        items: [],
      });

      await CartService.getCartByStore("user-1", "store-1");

      expect(prisma.cart.findUnique).toHaveBeenCalledWith({
        where: { userId: "user-1" },
        include: {
          items: {
            where: {
              product: {
                storeId: "store-1",
              },
            },
            include: expect.any(Object),
            orderBy: { createdAt: "desc" },
          },
        },
      });
    });

    it("returns full cart", async () => {
      (prisma.cart.findUnique as jest.Mock).mockResolvedValue({
        id: "cart-1",
        userId: "user-1",
        items: [{ id: "item-1" }],
      });

      const result = await CartService.getFullCart("user-1");

      expect(result?.items).toHaveLength(1);
      expect(prisma.cart.findUnique).toHaveBeenCalledWith({
        where: { userId: "user-1" },
        include: expect.any(Object),
      });
    });
  });

  describe("updateItemQuantity", () => {
    it("rejects quantity less than 1", async () => {
      await expect(
        CartService.updateItemQuantity("item-1", 0, "user-1"),
      ).rejects.toThrow("Quantity must be at least 1");
    });

    it("throws when item does not exist", async () => {
      (prisma.cartItem.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        CartService.updateItemQuantity("item-1", 2, "user-1"),
      ).rejects.toThrow("Cart item not found");
    });

    it("throws when requested quantity exceeds stock", async () => {
      (prisma.cartItem.findUnique as jest.Mock).mockResolvedValue({
        id: "item-1",
        cart: { userId: "user-1" },
        product: { quantity: 2, productName: "Phone" },
      });

      await expect(
        CartService.updateItemQuantity("item-1", 3, "user-1"),
      ).rejects.toThrow("Cannot set quantity to 3. Only 2 items available");
    });

    it("updates quantity when valid", async () => {
      (prisma.cartItem.findUnique as jest.Mock).mockResolvedValue({
        id: "item-1",
        cart: { userId: "user-1" },
        product: { quantity: 5, productName: "Phone" },
      });
      (prisma.cartItem.update as jest.Mock).mockResolvedValue({
        id: "item-1",
        quantity: 4,
      });

      const result = await CartService.updateItemQuantity(
        "item-1",
        4,
        "user-1",
      );

      expect(result.quantity).toBe(4);
      expect(prisma.cartItem.update).toHaveBeenCalledWith({
        where: { id: "item-1" },
        data: { quantity: 4 },
        include: expect.any(Object),
      });
    });
  });

  describe("remove/clear/count", () => {
    it("removes an item", async () => {
      (prisma.cartItem.findUnique as jest.Mock).mockResolvedValue({
        id: "item-1",
        cart: { userId: "user-1" },
      });
      (prisma.cartItem.delete as jest.Mock).mockResolvedValue({ id: "item-1" });

      const result = await CartService.removeItem("item-1", "user-1");

      expect(result).toEqual({ id: "item-1" });
    });

    it("clears cart when cart exists", async () => {
      (prisma.cart.findUnique as jest.Mock).mockResolvedValue({ id: "cart-1" });
      (prisma.cartItem.deleteMany as jest.Mock).mockResolvedValue({ count: 3 });

      const result = await CartService.clearCart("user-1");

      expect(result).toEqual({ deleted: 3 });
    });

    it("returns zero when cart is missing", async () => {
      (prisma.cart.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(CartService.clearCart("user-1")).resolves.toEqual({
        deleted: 0,
      });
    });

    it("clears cart by store", async () => {
      (prisma.cart.findUnique as jest.Mock).mockResolvedValue({ id: "cart-1" });
      (prisma.cartItem.findMany as jest.Mock).mockResolvedValue([
        { id: "item-1" },
        { id: "item-2" },
      ]);
      (prisma.cartItem.deleteMany as jest.Mock).mockResolvedValue({ count: 2 });

      const result = await CartService.clearCartByStore("user-1", "store-1");

      expect(result).toEqual({ deleted: 2 });
      expect(prisma.cartItem.findMany).toHaveBeenCalledWith({
        where: {
          cartId: "cart-1",
          product: {
            storeId: "store-1",
          },
        },
        select: { id: true },
      });
      expect(prisma.cartItem.deleteMany).toHaveBeenCalledWith({
        where: {
          id: {
            in: ["item-1", "item-2"],
          },
        },
      });
    });

    it("returns zero when counting without cart", async () => {
      (prisma.cart.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        CartService.getCartCountByStore("user-1", "store-1"),
      ).resolves.toBe(0);
    });

    it("counts cart items by store", async () => {
      (prisma.cart.findUnique as jest.Mock).mockResolvedValue({ id: "cart-1" });
      (prisma.cartItem.count as jest.Mock).mockResolvedValue(5);

      await expect(
        CartService.getCartCountByStore("user-1", "store-1"),
      ).resolves.toBe(5);
      expect(prisma.cartItem.count).toHaveBeenCalledWith({
        where: {
          cartId: "cart-1",
          product: {
            storeId: "store-1",
          },
        },
      });
    });
  });

  describe("syncLocalCart", () => {
    it("covers add, update, and failure branches", async () => {
      const tx = {
        cart: {
          findUnique: jest.fn().mockResolvedValue({ id: "cart-1" }),
          create: jest.fn(),
        },
        product: {
          findUnique: jest
            .fn()
            .mockResolvedValueOnce({ quantity: 5, productName: "Phone A" })
            .mockResolvedValueOnce({ quantity: 2, productName: "Phone B" })
            .mockResolvedValueOnce(null)
            .mockResolvedValueOnce({ quantity: 1, productName: "Phone C" }),
        },
        cartItem: {
          findFirst: jest
            .fn()
            .mockResolvedValueOnce({ id: "item-1", quantity: 1 })
            .mockResolvedValueOnce(null),
          update: jest.fn().mockResolvedValue({ id: "item-1", quantity: 3 }),
          create: jest.fn().mockResolvedValue({ id: "item-2", quantity: 1 }),
        },
      };

      (prisma.$transaction as jest.Mock).mockImplementation(
        async (callback: any) => callback(tx),
      );

      const result = await CartService.syncLocalCart("user-1", [
        { productId: 1, quantity: 2 },
        { productId: 2, quantity: 3 },
        { productId: 3, quantity: 1 },
        { productId: 4, quantity: 1 },
      ]);

      expect(result.added).toHaveLength(1);
      expect(result.updated).toHaveLength(1);
      expect(result.failed).toHaveLength(2);
    });
  });
});
