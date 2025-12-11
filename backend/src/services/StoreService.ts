// src/services/StoreService.ts
import prisma from "../utils/prisma";
import { AppError } from "../middlewares/errorHandler";

export class StoreService {
  /**
   * Get store by slug or ID
   */
  async getStoreBySlug(slug: string) {
    console.log("📥 Service: Fetching store with slug:", slug);

    const store = await prisma.store.findUnique({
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
      throw new AppError("Shop not found", 404);
    }

    console.log("✅ Store found:", store.name, "(ID:", store.id, ")");
    return store;
  }

  /**
   * Update store (Appearance)
   * Supports update by ID or Slug
   */
  async updateStore(
    idOrSlug: string,
    data: {
      name?: string;
      description?: string;
      logoUrl?: string;
      bannerUrl?: string;
    }
  ) {
    console.log("📝 Service: Updating store:", idOrSlug);
    console.log("📝 Update data:", data);

    // Find store by ID or Slug
    const existingStore = await prisma.store.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
    });

    if (!existingStore) {
      console.warn("⚠️ Store not found for update:", idOrSlug);
      throw new AppError("Store not found", 404);
    }

    console.log(
      "✅ Found store to update:",
      existingStore.name,
      "(ID:",
      existingStore.id,
      ")"
    );

    // Prepare update data
    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.description !== undefined)
      updateData.description = data.description;
    if (data.logoUrl !== undefined) updateData.logoUrl = data.logoUrl;
    if (data.bannerUrl !== undefined) updateData.bannerUrl = data.bannerUrl;

    // Update store
    const updatedStore = await prisma.store.update({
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

export default new StoreService();
