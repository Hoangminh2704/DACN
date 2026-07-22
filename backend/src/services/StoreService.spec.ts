import StoreService from "./StoreService";
import { AppError } from "../middlewares/errorHandler";
import prisma from "../utils/prisma";

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    store: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  },
}));

describe("StoreService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("gets a store by slug", async () => {
    (prisma.store.findUnique as jest.Mock).mockResolvedValue({
      id: "store-1",
      slug: "my-shop",
      name: "My Shop",
    });

    const result = await StoreService.getStoreBySlug("my-shop");

    expect(result.slug).toBe("my-shop");
    expect(prisma.store.findUnique).toHaveBeenCalledWith({
      where: { slug: "my-shop" },
      select: expect.any(Object),
    });
  });

  it("throws when store is not found", async () => {
    (prisma.store.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(StoreService.getStoreById("missing")).rejects.toBeInstanceOf(
      AppError,
    );
  });

  it("lists marketplace stores", async () => {
    (prisma.store.findMany as jest.Mock).mockResolvedValue([{ id: "store-1" }]);

    const result = await StoreService.getMarketplaceStores();

    expect(result).toEqual([{ id: "store-1" }]);
    expect(prisma.store.findMany).toHaveBeenCalledWith({
      orderBy: { createdAt: "desc" },
      select: expect.any(Object),
    });
  });

  it("updates store data by slug", async () => {
    (prisma.store.findFirst as jest.Mock).mockResolvedValue({
      id: "store-1",
      slug: "my-shop",
    });
    (prisma.store.update as jest.Mock).mockResolvedValue({
      id: "store-1",
      slug: "my-shop",
      name: "Updated Shop",
      description: "New description",
    });

    const result = await StoreService.updateStore("my-shop", {
      name: "Updated Shop",
      description: "New description",
      themeColor: "#111111",
    });

    expect(result.name).toBe("Updated Shop");
    expect(prisma.store.update).toHaveBeenCalledWith({
      where: { id: "store-1" },
      data: {
        name: "Updated Shop",
        description: "New description",
        themeColor: "#111111",
      },
      select: expect.any(Object),
    });
  });

  it("updates the layout config for about page", async () => {
    (prisma.store.update as jest.Mock).mockResolvedValue({
      id: "store-1",
      homeLayoutConfig: null,
      aboutLayoutConfig: { sections: ["hero"] },
    });

    const result = await StoreService.updateLayoutConfig(
      "store-1",
      { sections: ["hero"] },
      "about",
    );

    expect(result.aboutLayoutConfig).toEqual({ sections: ["hero"] });
    expect(prisma.store.update).toHaveBeenCalledWith({
      where: { id: "store-1" },
      data: { aboutLayoutConfig: { sections: ["hero"] } },
      select: {
        id: true,
        homeLayoutConfig: true,
        aboutLayoutConfig: true,
      },
    });
  });
});
