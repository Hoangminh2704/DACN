import ProductService from "./ProductService";
import { AppError } from "../middlewares/errorHandler";
import prisma from "../utils/prisma";
import QdrantVectorService from "./QdrantVectorService";

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    product: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    store: {
      findUnique: jest.fn(),
    },
  },
  injectStoreId: (args: any, storeId: string) => {
    if (args == null) return args;
    if ("where" in args) {
      return { ...args, where: { ...(args.where ?? {}), storeId } };
    }
    if ("data" in args && !Array.isArray(args.data)) {
      return { ...args, data: { ...args.data, storeId } };
    }
    if ("data" in args && Array.isArray(args.data)) {
      return {
        ...args,
        data: args.data.map((item: any) => ({ ...item, storeId })),
      };
    }
    return args;
  },
}));
jest.mock("./QdrantVectorService", () => ({
  __esModule: true,
  default: {
    syncProductToVectorDB: jest.fn(),
    deleteProductFromVectorDB: jest.fn(),
  },
}));

describe("ProductService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("gets products by store and search filters", async () => {
    (prisma.product.findMany as jest.Mock).mockResolvedValue([
      { id: 1, productName: "Phone X" },
    ]);

    const result = await ProductService.getProducts({
      storeId: "store-1",
      search: "phone",
      type: "Electronics",
      brand: "Brand A",
    });

    expect(result).toEqual([{ id: 1, productName: "Phone X" }]);
    expect(prisma.product.findMany).toHaveBeenCalledWith({
      where: {
        AND: [
          {
            OR: [
              { productName: { contains: "phone", mode: "insensitive" } },
              { description: { contains: "phone", mode: "insensitive" } },
              { category: { contains: "phone", mode: "insensitive" } },
              { sku: { contains: "phone", mode: "insensitive" } },
            ],
          },
          { category: { equals: "Electronics", mode: "insensitive" } },
        ],
        storeId: "store-1",
      },
      orderBy: { createdAt: "desc" },
    });
  });

  it("creates a product and syncs it to Qdrant", async () => {
    (prisma.store.findUnique as jest.Mock).mockResolvedValue({ id: "store-1" });
    (prisma.product.create as jest.Mock).mockResolvedValue({
      id: 10,
      storeId: "store-1",
      productName: "Phone X",
      price: 12000000,
      quantity: 0,
      stockStatus: "OUT_OF_STOCK",
    });

    const result = await ProductService.createProduct({
      storeId: "store-1",
      productName: "Phone X",
      price: 12000000,
      quantity: 0,
      category: "Electronics",
      description: "Test phone",
    });

    expect(result.stockStatus).toBe("OUT_OF_STOCK");
    expect(prisma.product.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        storeId: "store-1",
        productName: "Phone X",
        imageUrl: "https://via.placeholder.com/300",
        stockStatus: "OUT_OF_STOCK",
      }),
    });
    expect(QdrantVectorService.syncProductToVectorDB).toHaveBeenCalledWith(
      result,
    );
  });

  it("updates a product and recalculates stock status", async () => {
    (prisma.product.findUnique as jest.Mock).mockResolvedValue({
      id: 10,
      storeId: "store-1",
    });
    (prisma.product.update as jest.Mock).mockResolvedValue({
      id: 10,
      storeId: "store-1",
      quantity: 3,
      stockStatus: "IN_STOCK",
    });

    const result = await ProductService.updateProduct(10, "store-1", {
      quantity: 3,
      productName: "Updated Phone",
    });

    expect(result.stockStatus).toBe("IN_STOCK");
    expect(prisma.product.update).toHaveBeenCalledWith({
      where: { id: 10, storeId: "store-1" },
      data: expect.objectContaining({
        quantity: 3,
        productName: "Updated Phone",
        stockStatus: "IN_STOCK",
      }),
    });
    expect(QdrantVectorService.syncProductToVectorDB).toHaveBeenCalledWith(
      result,
    );
  });

  it("throws when product does not exist", async () => {
    (prisma.product.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(
      ProductService.getProductById(999, "store-1"),
    ).rejects.toBeInstanceOf(AppError);
  });

  it("deletes a product and clears vector data", async () => {
    (prisma.product.findUnique as jest.Mock).mockResolvedValue({ id: 10 });
    (prisma.product.delete as jest.Mock).mockResolvedValue({});

    const result = await ProductService.deleteProduct(10, "store-1");

    expect(result).toEqual({ message: "Product deleted successfully" });
    expect(QdrantVectorService.deleteProductFromVectorDB).toHaveBeenCalledWith(
      10,
    );
    expect(prisma.product.delete).toHaveBeenCalledWith({
      where: { id: 10, storeId: "store-1" },
    });
  });
});
