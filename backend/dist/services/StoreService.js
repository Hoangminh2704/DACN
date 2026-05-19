"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StoreService = void 0;
// src/services/StoreService.ts
const prisma_1 = __importDefault(require("../utils/prisma"));
const errorHandler_1 = require("../middlewares/errorHandler");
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
class StoreService {
    async getStoreById(id) {
        const store = await prisma_1.default.store.findUnique({
            where: { id },
            select: STORE_SELECT_FIELDS,
        });
        if (!store) {
            throw new errorHandler_1.AppError("Shop not found", 404);
        }
        return store;
    }
    async getStoreBySlug(slug) {
        const store = await prisma_1.default.store.findUnique({
            where: { slug },
            select: STORE_SELECT_FIELDS,
        });
        if (!store) {
            throw new errorHandler_1.AppError("Shop not found", 404);
        }
        return store;
    }
    async getMarketplaceStores() {
        return prisma_1.default.store.findMany({
            orderBy: { createdAt: "desc" },
            select: MARKETPLACE_STORE_SELECT_FIELDS,
        });
    }
    async updateStore(idOrSlug, data) {
        const existingStore = await prisma_1.default.store.findFirst({
            where: {
                OR: [{ id: idOrSlug }, { slug: idOrSlug }],
            },
        });
        if (!existingStore) {
            throw new errorHandler_1.AppError("Store not found", 404);
        }
        const updateData = {};
        Object.entries(data).forEach(([key, value]) => {
            if (value !== undefined) {
                updateData[key] = value;
            }
        });
        const updatedStore = await prisma_1.default.store.update({
            where: { id: existingStore.id },
            data: updateData,
            select: STORE_SELECT_FIELDS,
        });
        return updatedStore;
    }
    async updateLayoutConfig(storeId, layoutConfig, page) {
        const configField = page === "about" ? "aboutLayoutConfig" : "homeLayoutConfig";
        return prisma_1.default.store.update({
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
exports.StoreService = StoreService;
exports.default = new StoreService();
