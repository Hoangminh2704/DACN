// src/services/StoreService.ts
import prisma from "../utils/prisma";
import { AppError } from "../middlewares/errorHandler";

export class StoreService {
  /**
   * Get store by ID (full fields including branding)
   */
  async getStoreById(id: string) {
    console.log("📥 Service: Fetching store by ID:", id);

    const store = await prisma.store.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        bannerUrl: true,
        faviconUrl: true,
        themeColor: true,
        description: true,
        phone: true,
        email: true,
        address: true,
        socialLinks: true,
        heroBanners: true,
        featuredBanner1: true,
        featuredBanner2: true,
        introCoverUrl: true,
        introHeadline: true,
        introContent: true,
      },
    } as any);

    if (!store) {
      console.warn("⚠️ Store not found for ID:", id);
      throw new AppError("Shop not found", 404);
    }

    console.log("✅ Store found:", store.name, "(ID:", store.id, ")");
    return store;
  }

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
   * Update store (Appearance & Settings)
   * Supports update by ID or Slug
   */
  async updateStore(
    idOrSlug: string,
    data: {
      name?: string;
      description?: string;
      logoUrl?: string;
      bannerUrl?: string;
      faviconUrl?: string;
      themeColor?: string;
      phone?: string | null;
      email?: string | null;
      address?: string | null;
      socialLinks?: any;
      heroBanners?: string[];
      featuredBanner1?: string;
      featuredBanner2?: string;
      introCoverUrl?: string;
      introHeadline?: string;
      introContent?: string;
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
    if (data.faviconUrl !== undefined) updateData.faviconUrl = data.faviconUrl;
    if (data.themeColor !== undefined) updateData.themeColor = data.themeColor;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.address !== undefined) updateData.address = data.address;
    if (data.socialLinks !== undefined)
      updateData.socialLinks = data.socialLinks;
    if (data.heroBanners !== undefined)
      updateData.heroBanners = data.heroBanners;
    if (data.featuredBanner1 !== undefined)
      updateData.featuredBanner1 = data.featuredBanner1;
    if (data.featuredBanner2 !== undefined)
      updateData.featuredBanner2 = data.featuredBanner2;
    if (data.introCoverUrl !== undefined)
      updateData.introCoverUrl = data.introCoverUrl;
    if (data.introHeadline !== undefined)
      updateData.introHeadline = data.introHeadline;
    if (data.introContent !== undefined)
      updateData.introContent = data.introContent;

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
        faviconUrl: true,
        themeColor: true,
        description: true,
        phone: true,
        email: true,
        address: true,
        socialLinks: true,
        heroBanners: true,
        featuredBanner1: true,
        featuredBanner2: true,
        introCoverUrl: true,
        introHeadline: true,
        introContent: true,
      },
    } as any);

    console.log("✅ Store updated successfully:", updatedStore.name);
    return updatedStore;
  }
}

export default new StoreService();
