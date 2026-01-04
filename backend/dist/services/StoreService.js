"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StoreService = void 0;
// src/services/StoreService.ts
const prisma_1 = __importDefault(require("../utils/prisma"));
const errorHandler_1 = require("../middlewares/errorHandler");
class StoreService {
    /**
     * Get store by ID (full fields including branding)
     */
    async getStoreById(id) {
        console.log("📥 Service: Fetching store by ID:", id);
        const store = await prisma_1.default.store.findUnique({
            where: { id },
            select: {
                id: true,
                name: true,
                slug: true,
                ownerId: true,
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
                aboutLayoutConfig: true,
                aiConfig: true,
            },
        });
        if (!store) {
            console.warn("⚠️ Store not found for ID:", id);
            throw new errorHandler_1.AppError("Shop not found", 404);
        }
        console.log("✅ Store found:", store.name, "(ID:", store.id, ")");
        return store;
    }
    /**
     * Get store by slug or ID
     */
    async getStoreBySlug(slug) {
        console.log("📥 Service: Fetching store with slug:", slug);
        const store = await prisma_1.default.store.findUnique({
            where: { slug },
            select: {
                id: true,
                name: true,
                slug: true,
                logoUrl: true,
                bannerUrl: true,
                description: true,
                phone: true,
                email: true,
                address: true,
                heroBanners: true,
                faviconUrl: true,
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
                aboutLayoutConfig: true,
            },
        });
        if (!store) {
            console.warn("⚠️ Store not found for slug:", slug);
            throw new errorHandler_1.AppError("Shop not found", 404);
        }
        console.log("✅ Store found:", store.name, "(ID:", store.id, ")");
        return store;
    }
    /**
     * Update store (Appearance & Settings)
     * Supports update by ID or Slug
     */
    async updateStore(idOrSlug, data) {
        console.log("📝 Service: Updating store:", idOrSlug);
        console.log("📝 Update data:", data);
        // Find store by ID or Slug
        const existingStore = await prisma_1.default.store.findFirst({
            where: {
                OR: [{ id: idOrSlug }, { slug: idOrSlug }],
            },
        });
        if (!existingStore) {
            console.warn("⚠️ Store not found for update:", idOrSlug);
            throw new errorHandler_1.AppError("Store not found", 404);
        }
        console.log("✅ Found store to update:", existingStore.name, "(ID:", existingStore.id, ")");
        // Prepare update data
        const updateData = {};
        if (data.name !== undefined)
            updateData.name = data.name;
        if (data.description !== undefined)
            updateData.description = data.description;
        if (data.logoUrl !== undefined)
            updateData.logoUrl = data.logoUrl;
        if (data.faviconUrl !== undefined)
            updateData.faviconUrl = data.faviconUrl;
        if (data.bannerUrl !== undefined)
            updateData.bannerUrl = data.bannerUrl;
        if (data.themeColor !== undefined)
            updateData.themeColor = data.themeColor;
        if (data.phone !== undefined)
            updateData.phone = data.phone;
        if (data.email !== undefined)
            updateData.email = data.email;
        if (data.address !== undefined)
            updateData.address = data.address;
        if (data.socialLinks !== undefined)
            updateData.socialLinks = data.socialLinks;
        if (data.heroBanners !== undefined)
            updateData.heroBanners = data.heroBanners;
        if (data.featuredBanner1 !== undefined)
            updateData.featuredBanner1 = data.featuredBanner1;
        if (data.featuredBanner2 !== undefined)
            updateData.featuredBanner2 = data.featuredBanner2;
        // NEW: 3 Banner Types
        if (data.categoryBanners !== undefined)
            updateData.categoryBanners = data.categoryBanners;
        if (data.verticalBanner !== undefined)
            updateData.verticalBanner = data.verticalBanner;
        if (data.discountBanner !== undefined)
            updateData.discountBanner = data.discountBanner;
        if (data.horizontalBanner !== undefined)
            updateData.horizontalBanner = data.horizontalBanner;
        if (data.introCoverUrl !== undefined)
            updateData.introCoverUrl = data.introCoverUrl;
        if (data.introHeadline !== undefined)
            updateData.introHeadline = data.introHeadline;
        if (data.introContent !== undefined)
            updateData.introContent = data.introContent;
        if (data.introCoverFeatures !== undefined)
            updateData.introCoverFeatures = data.introCoverFeatures;
        if (data.introShopImage !== undefined)
            updateData.introShopImage = data.introShopImage;
        if (data.introShopTitle !== undefined)
            updateData.introShopTitle = data.introShopTitle;
        if (data.introShopDescription !== undefined)
            updateData.introShopDescription = data.introShopDescription;
        if (data.introFieldDescription !== undefined)
            updateData.introFieldDescription = data.introFieldDescription;
        if (data.introFieldItems !== undefined)
            updateData.introFieldItems = data.introFieldItems;
        if (data.introProcessDescription !== undefined)
            updateData.introProcessDescription = data.introProcessDescription;
        if (data.introSlidesDescription !== undefined)
            updateData.introSlidesDescription = data.introSlidesDescription;
        if (data.introSlides !== undefined)
            updateData.introSlides = data.introSlides;
        if (data.aiConfig !== undefined)
            updateData.aiConfig = data.aiConfig;
        // Update store
        const updatedStore = await prisma_1.default.store.update({
            where: { id: existingStore.id },
            data: updateData,
            select: {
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
                aboutLayoutConfig: true,
                aiConfig: true,
            },
        });
        console.log("✅ Store updated successfully:", updatedStore.name);
        return updatedStore;
    }
    /**
     * Update layout configuration
     */
    async updateLayoutConfig(storeId, layoutConfig, page) {
        console.log(`📝 Service: Updating ${page || "home"} layout config for store:`, storeId);
        const configField = page === "about" ? "aboutLayoutConfig" : "homeLayoutConfig";
        const updatedStore = await prisma_1.default.store.update({
            where: { id: storeId },
            data: { [configField]: layoutConfig },
            select: {
                id: true,
                homeLayoutConfig: true,
                aboutLayoutConfig: true,
            },
        });
        console.log(`✅ ${page || "home"} layout config updated successfully`);
        return updatedStore;
    }
}
exports.StoreService = StoreService;
exports.default = new StoreService();
