// src/services/StoreService.ts
import prisma from "../utils/prisma";
import { AppError } from "../middlewares/errorHandler";

const STORE_SELECT_FIELDS = {
  id: true,
  name: true,
  slug: true,
  logoUrl: true,
  faviconUrl: true,
  bannerUrl: true,
  themeColor: true,
  description: true,
  phone: true,
  email: true,
  address: true,
  socialLinks: true,
  heroBanners: true,
  featuredBanner1: true,
  featuredBanner2: true,
  categoryBanners: true,
  verticalBanner: true,
  discountBanner: true,
  horizontalBanner: true,
  introCoverUrl: true,
  introHeadline: true,
  introContent: true,
  introCoverFeatures: true,
  introShopImage: true,
  introShopTitle: true,
  introShopDescription: true,
  introFieldDescription: true,
  introFieldItems: true,
  introProcessDescription: true,
  introSlidesDescription: true,
  introSlides: true,
  homeLayoutConfig: true,
  marketplaceCardBanner: true,
  aboutLayoutConfig: true,
  aiConfig: true,
};

const MARKETPLACE_STORE_SELECT_FIELDS = {
  id: true,
  name: true,
  slug: true,
  logoUrl: true,
  bannerUrl: true,
  marketplaceCardBanner: true,
  description: true,
  themeColor: true,
  createdAt: true,
  _count: {
    select: {
      products: true,
      Category: true,
    },
  },
};

export class StoreService {
  async getStoreById(id: string) {
    const store = await prisma.store.findUnique({
      where: { id },
      select: STORE_SELECT_FIELDS,
    });

    if (!store) {
      throw new AppError("Shop not found", 404);
    }

    return store;
  }

  async getStoreBySlug(slug: string) {
    const store = await prisma.store.findUnique({
      where: { slug },
      select: STORE_SELECT_FIELDS,
    });

    if (!store) {
      throw new AppError("Shop not found", 404);
    }

    return store;
  }

  async getMarketplaceStores() {
    return prisma.store.findMany({
      orderBy: { createdAt: "desc" },
      select: MARKETPLACE_STORE_SELECT_FIELDS,
    });
  }

  async updateStore(
    idOrSlug: string,
    data: {
      name?: string;
      description?: string;
      logoUrl?: string;
      faviconUrl?: string;
      bannerUrl?: string;
      themeColor?: string;
      phone?: string | null;
      email?: string | null;
      address?: string | null;
      socialLinks?: any;
      heroBanners?: string[];
      featuredBanner1?: string;
      featuredBanner2?: string;
      categoryBanners?: any;
      verticalBanner?: any;
      discountBanner?: string;
      marketplaceCardBanner?: string;
      horizontalBanner?: any;
      introCoverUrl?: string;
      introHeadline?: string;
      introContent?: string;
      introCoverFeatures?: any;
      introShopImage?: string;
      introShopTitle?: string;
      introShopDescription?: string;
      introFieldDescription?: string;
      introFieldItems?: any;
      introProcessDescription?: string;
      introSlidesDescription?: string;
      introSlides?: any;
      aiConfig?: any;
    },
  ) {
    const existingStore = await prisma.store.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
    });

    if (!existingStore) {
      throw new AppError("Store not found", 404);
    }

    const updateData: any = {};
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined) {
        updateData[key] = value;
      }
    });

    const updatedStore = await prisma.store.update({
      where: { id: existingStore.id },
      data: updateData,
      select: STORE_SELECT_FIELDS,
    });

    return updatedStore;
  }

  async updateLayoutConfig(storeId: string, layoutConfig: any, page?: string) {
    const configField =
      page === "about" ? "aboutLayoutConfig" : "homeLayoutConfig";

    return prisma.store.update({
      where: { id: storeId },
      data: { [configField]: layoutConfig },
      select: {
        id: true,
        homeLayoutConfig: true,
        aboutLayoutConfig: true,
      },
    });
  }
}

export default new StoreService();
