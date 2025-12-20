// src/controllers/StoreController.ts
import { Request, Response } from "express";
import { catchAsync } from "../utils/catchAsync";
import StoreService from "../services/StoreService";
import StorageService from "../services/StorageService";

export class StoreController {
  /**
   * GET /api/store/:slug
   * Get store information by slug
   */
  getStoreBySlug = catchAsync(async (req: Request, res: Response) => {
    const { slug } = req.params;

    const store = await StoreService.getStoreBySlug(slug);

    // Return simple response (for backward compatibility with Frontend)
    res.json(store);
  });

  /**
   * PUT /api/store/:idOrSlug
   * Update store appearance (with file upload)
   */
  updateStore = catchAsync(async (req: Request, res: Response) => {
    const { idOrSlug } = req.params;
    const { name, description } = req.body;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    // Prepare update data
    const updateData: any = { name, description };

    // Handle logo upload - Upload to Supabase
    if (files?.logo && files.logo[0]) {
      console.log("📤 Uploading logo to Supabase...");
      const logoUrl = await StorageService.uploadFile(files.logo[0], "logos");
      updateData.logoUrl = logoUrl;
      console.log("✅ Logo uploaded to Supabase:", logoUrl);
    }

    // Handle banner upload - Upload to Supabase
    if (files?.banner && files.banner[0]) {
      console.log("📤 Uploading banner to Supabase...");
      const bannerUrl = await StorageService.uploadFile(
        files.banner[0],
        "banners"
      );
      updateData.bannerUrl = bannerUrl;
      console.log("✅ Banner uploaded to Supabase:", bannerUrl);
    }

    const updatedStore = await StoreService.updateStore(idOrSlug, updateData);

    // Return simple response (for backward compatibility)
    res.json(updatedStore);
  });

  /**
   * GET /api/store/settings/:storeId
   * Get full store settings (including branding, contact info, social links)
   */
  getStoreSettings = catchAsync(async (req: Request, res: Response) => {
    const { storeId } = req.params;

    const store = await StoreService.getStoreById(storeId);

    res.json({
      success: true,
      data: {
        id: store.id,
        name: store.name,
        slug: store.slug,
        // Branding
        logoUrl: store.logoUrl,
        faviconUrl: (store as any).faviconUrl,
        bannerUrl: store.bannerUrl, // Legacy
        themeColor: store.themeColor,
        // Homepage
        heroBanners: (store as any).heroBanners,
        featuredBanner1: (store as any).featuredBanner1,
        featuredBanner2: (store as any).featuredBanner2,
        // Introduction
        introCoverUrl: (store as any).introCoverUrl,
        introHeadline: (store as any).introHeadline,
        introContent: (store as any).introContent,
        // Contact
        description: store.description,
        phone: store.phone,
        email: store.email,
        address: store.address,
        socialLinks: store.socialLinks,
      },
    });
  });

  /**
   * PATCH /api/store/settings/:storeId
   * Update store settings (branding, contact, social links)
   * Supports multipart form data for logo/banner uploads
   */
  updateStoreSettings = catchAsync(async (req: Request, res: Response) => {
    const { storeId } = req.params;
    const {
      name,
      description,
      themeColor,
      phone,
      email,
      address,
      socialLinks,
    } = req.body;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    // Prepare update data
    const updateData: any = {};

    // Basic fields
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (themeColor !== undefined) updateData.themeColor = themeColor;
    if (phone !== undefined) updateData.phone = phone || null;
    if (email !== undefined) updateData.email = email || null;
    if (address !== undefined) updateData.address = address || null;

    // Parse socialLinks if sent as JSON string
    if (socialLinks) {
      try {
        updateData.socialLinks =
          typeof socialLinks === "string"
            ? JSON.parse(socialLinks)
            : socialLinks;
      } catch (error) {
        console.error("❌ Failed to parse socialLinks:", error);
      }
    }

    // Handle logo upload - Upload to Supabase
    if (files?.logo && files.logo[0]) {
      console.log("📤 Uploading logo to Supabase...");
      const logoUrl = await StorageService.uploadFile(files.logo[0], "logos");
      updateData.logoUrl = logoUrl;
      console.log("✅ Logo uploaded to Supabase:", logoUrl);
    }

    // Handle banner upload - Upload to Supabase
    if (files?.banner && files.banner[0]) {
      console.log("📤 Uploading banner to Supabase...");
      const bannerUrl = await StorageService.uploadFile(
        files.banner[0],
        "banners"
      );
      updateData.bannerUrl = bannerUrl;
      console.log("✅ Banner uploaded to Supabase:", bannerUrl);
    }

    const updatedStore = await StoreService.updateStore(storeId, updateData);

    res.json({
      success: true,
      message: "Store settings updated successfully",
      data: {
        id: updatedStore.id,
        name: updatedStore.name,
        slug: updatedStore.slug,
        logoUrl: updatedStore.logoUrl,
        bannerUrl: updatedStore.bannerUrl,
        themeColor: updatedStore.themeColor,
        description: updatedStore.description,
        phone: updatedStore.phone,
        email: updatedStore.email,
        address: updatedStore.address,
        socialLinks: updatedStore.socialLinks,
      },
    });
  });

  /**
   * PATCH /api/store/appearance/:storeId
   * Update store appearance with Supabase Storage uploads
   * Handles: logo, favicon, hero banners, featured banners, intro cover
   */
  updateAppearance = catchAsync(async (req: Request, res: Response) => {
    const { storeId } = req.params;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    console.log("📦 Appearance update request for store:", storeId);
    console.log("📁 Files received:", Object.keys(files || {}));
    console.log("📝 Body fields:", Object.keys(req.body));

    // Prepare update data
    const updateData: any = {};

    try {
      // 1. Upload Logo (single file)
      if (files?.logo && files.logo[0]) {
        console.log("📤 Uploading logo...");
        const logoUrl = await StorageService.uploadFile(files.logo[0], "logos");
        updateData.logoUrl = logoUrl;
      }

      // 2. Upload Favicon (single file)
      if (files?.favicon && files.favicon[0]) {
        console.log("📤 Uploading favicon...");
        const faviconUrl = await StorageService.uploadFile(
          files.favicon[0],
          "favicons"
        );
        updateData.faviconUrl = faviconUrl;
      }

      // 3. Upload Hero Banners (multiple files - slider)
      if (files?.heroBanners && files.heroBanners.length > 0) {
        console.log(`📤 Uploading ${files.heroBanners.length} hero banners...`);
        const heroBannerUrls = await StorageService.uploadMultipleFiles(
          files.heroBanners,
          "banners/hero"
        );

        // Check if we should append or replace
        const appendBanners = req.body.appendHeroBanners === "true";

        if (appendBanners) {
          // Append to existing banners
          const currentStore = (await StoreService.getStoreById(
            storeId
          )) as any;
          updateData.heroBanners = [
            ...(currentStore.heroBanners || []),
            ...heroBannerUrls,
          ];
          console.log("➕ Appending hero banners to existing ones");
        } else {
          // Replace all banners
          updateData.heroBanners = heroBannerUrls;
          console.log("🔄 Replacing all hero banners");
        }
      }

      // 4. Upload Featured Banner 1 (single file)
      if (files?.featuredBanner1 && files.featuredBanner1[0]) {
        console.log("📤 Uploading featured banner 1...");
        const bannerUrl = await StorageService.uploadFile(
          files.featuredBanner1[0],
          "banners/featured"
        );
        updateData.featuredBanner1 = bannerUrl;
      }

      // 5. Upload Featured Banner 2 (single file)
      if (files?.featuredBanner2 && files.featuredBanner2[0]) {
        console.log("📤 Uploading featured banner 2...");
        const bannerUrl = await StorageService.uploadFile(
          files.featuredBanner2[0],
          "banners/featured"
        );
        updateData.featuredBanner2 = bannerUrl;
      }

      // 6. Upload Intro Cover (single file)
      if (files?.introCover && files.introCover[0]) {
        console.log("📤 Uploading intro cover...");
        const introCoverUrl = await StorageService.uploadFile(
          files.introCover[0],
          "intro"
        );
        updateData.introCoverUrl = introCoverUrl;
      }

      // 7. Update text fields (intro headline & content)
      if (req.body.introHeadline !== undefined) {
        updateData.introHeadline = req.body.introHeadline || null;
      }

      if (req.body.introContent !== undefined) {
        updateData.introContent = req.body.introContent || null;
      }

      // 8. Handle theme color if provided
      if (req.body.themeColor !== undefined) {
        updateData.themeColor = req.body.themeColor;
      }

      console.log("💾 Updating store with data:", updateData);

      // Update store in database
      const updatedStore = (await StoreService.updateStore(
        storeId,
        updateData
      )) as any;

      res.json({
        success: true,
        message: "Appearance updated successfully",
        data: {
          id: updatedStore.id,
          logoUrl: updatedStore.logoUrl,
          faviconUrl: updatedStore.faviconUrl,
          themeColor: updatedStore.themeColor,
          heroBanners: updatedStore.heroBanners,
          featuredBanner1: updatedStore.featuredBanner1,
          featuredBanner2: updatedStore.featuredBanner2,
          introCoverUrl: updatedStore.introCoverUrl,
          introHeadline: updatedStore.introHeadline,
          introContent: updatedStore.introContent,
        },
      });
    } catch (error) {
      console.error("❌ Appearance update error:", error);
      throw error;
    }
  });
}

export default new StoreController();
