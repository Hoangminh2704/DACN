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
     * Update store (Appearance)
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
        if (data.bannerUrl !== undefined)
            updateData.bannerUrl = data.bannerUrl;
        // Update store
        const updatedStore = await prisma_1.default.store.update({
            where: { id: existingStore.id },
            data: updateData,
            select: {
                id: true,
                name: true,
                slug: true,
                logoUrl: true,
                bannerUrl: true,
                description: true,
            },
        });
        console.log("✅ Store updated successfully:", updatedStore.name);
        return updatedStore;
    }
}
exports.StoreService = StoreService;
exports.default = new StoreService();
