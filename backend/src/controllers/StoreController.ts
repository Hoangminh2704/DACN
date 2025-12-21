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

    const store = (await StoreService.getStoreById(storeId)) as any;

    // Helper function to parse JSON fields
    const parseJsonField = (field: any) => {
      if (!field) return field;
      if (typeof field === 'string') {
        try {
          return JSON.parse(field);
        } catch {
          return field;
        }
      }
      return field;
    };

    res.json({
      success: true,
      data: {
        id: store.id,
        name: store.name,
        slug: store.slug,
        // Branding
        logoUrl: store.logoUrl,
        faviconUrl: store.faviconUrl,
        bannerUrl: store.bannerUrl,
        themeColor: store.themeColor,
        // Homepage
        heroBanners: store.heroBanners,
        featuredBanner1: store.featuredBanner1,
        featuredBanner2: store.featuredBanner2,
        // NEW: 3 Banner Types (parse JSON if needed)
        categoryBanners: parseJsonField(store.categoryBanners),
        verticalBanner: parseJsonField(store.verticalBanner),
        horizontalBanner: parseJsonField(store.horizontalBanner),
        // Introduction
        introCoverUrl: store.introCoverUrl,
        introHeadline: store.introHeadline,
        introContent: store.introContent,
        // Contact
        description: store.description,
        phone: store.phone,
        email: store.email,
        address: store.address,
        socialLinks: parseJsonField(store.socialLinks),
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
        console.log("📤 Uploading logo to Supabase...");
        const logoUrl = await StorageService.uploadFile(files.logo[0], "logos");
        updateData.logoUrl = logoUrl;
        console.log("✅ Logo uploaded:", logoUrl);
      }

      // 2. Upload Favicon (single file)
      if (files?.favicon && files.favicon[0]) {
        console.log("📤 Uploading favicon to Supabase...");
        const faviconUrl = await StorageService.uploadFile(
          files.favicon[0],
          "favicons"
        );
        updateData.faviconUrl = faviconUrl;
        console.log("✅ Favicon uploaded:", faviconUrl);
      }

      // 3. Upload Hero Banners (multiple files - slider)
      if (files?.heroBanners && files.heroBanners.length > 0) {
        console.log(
          `📤 Uploading ${files.heroBanners.length} hero banners to Supabase...`
        );
        const heroBannerUrls = await StorageService.uploadMultipleFiles(
          files.heroBanners,
          "slides"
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
          // Replace all banners - DELETE OLD FILES FROM SUPABASE
          const currentStore = (await StoreService.getStoreById(
            storeId
          )) as any;

          if (currentStore.heroBanners && currentStore.heroBanners.length > 0) {
            console.log(
              `🗑️  Deleting ${currentStore.heroBanners.length} old slide images...`
            );

            // Extract file paths from URLs and delete from Supabase
            for (const oldUrl of currentStore.heroBanners) {
              try {
                await StorageService.deleteFileByUrl(oldUrl);
              } catch (error) {
                console.error("⚠️ Failed to delete old slide:", oldUrl, error);
              }
            }
            console.log("✅ Old slides deleted successfully");
          }

          updateData.heroBanners = heroBannerUrls;
          console.log("🔄 Replacing all hero banners");
        }
        console.log("✅ Hero banners uploaded:", heroBannerUrls.length);
      }

      // 4. Upload Featured Banner 1 (single file)
      if (files?.featuredBanner1 && files.featuredBanner1[0]) {
        console.log("📤 Uploading featured banner 1 to Supabase...");
        const bannerUrl = await StorageService.uploadFile(
          files.featuredBanner1[0],
          "banners/featured"
        );
        updateData.featuredBanner1 = bannerUrl;
        console.log("✅ Featured banner 1 uploaded:", bannerUrl);
      }

      // 5. Upload Featured Banner 2 (single file)
      if (files?.featuredBanner2 && files.featuredBanner2[0]) {
        console.log("📤 Uploading featured banner 2 to Supabase...");
        const bannerUrl = await StorageService.uploadFile(
          files.featuredBanner2[0],
          "banners/featured"
        );
        updateData.featuredBanner2 = bannerUrl;
        console.log("✅ Featured banner 2 uploaded:", bannerUrl);
      }

      // 5a. Upload Category Banners (multiple files with metadata)
      if (files?.categoryBanners && files.categoryBanners.length > 0) {
        console.log(
          `📤 Uploading ${files.categoryBanners.length} category banners to Supabase...`
        );
        const categoryBannerUrls = await StorageService.uploadMultipleFiles(
          files.categoryBanners,
          "banners/categories"
        );

        // Parse metadata from body (sent as JSON string)
        let categoryBannersMetadata: Array<{
          header: string;
          content: string;
        }> = [];
        if (req.body.categoryBannersData) {
          try {
            categoryBannersMetadata = JSON.parse(req.body.categoryBannersData);
          } catch (e) {
            console.warn(
              "Failed to parse categoryBannersData, using empty array"
            );
          }
        }

        const newCategoryBanners = categoryBannerUrls.map(
          (imageUrl, index) => ({
            id: `category-${Date.now()}-${index}`,
            imageUrl,
            header: categoryBannersMetadata[index]?.header || "",
            content: categoryBannersMetadata[index]?.content || "",
          })
        );

        // ALWAYS APPEND category banners (user can add multiple)
        const currentStore = (await StoreService.getStoreById(storeId)) as any;
        const existingBanners = Array.isArray(currentStore.categoryBanners) 
          ? currentStore.categoryBanners 
          : [];
        
        updateData.categoryBanners = [
          ...existingBanners,
          ...newCategoryBanners
        ] as any;
        
        console.log(
          "✅ Category banners uploaded:",
          newCategoryBanners.length,
          "| Total now:",
          updateData.categoryBanners.length
        );
      }

      // 5b. Upload Vertical Banner (single file with metadata)
      if (files?.verticalBanner && files.verticalBanner[0]) {
        console.log("📤 Uploading vertical banner to Supabase...");
        const verticalBannerUrl = await StorageService.uploadFile(
          files.verticalBanner[0],
          "banners/vertical"
        );

        // Parse metadata from body (sent as JSON string)
        let verticalMetadata = { productName: "", discount: "", ctaText: "" };
        if (req.body.verticalBannerData) {
          try {
            verticalMetadata = JSON.parse(req.body.verticalBannerData);
          } catch (e) {
            console.warn("Failed to parse verticalBannerData");
          }
        }

        const verticalBannerData = {
          imageUrl: verticalBannerUrl,
          productName: verticalMetadata.productName || "",
          discount: verticalMetadata.discount || "",
          ctaText: verticalMetadata.ctaText || "",
        };

        updateData.verticalBanner = verticalBannerData as any;
        console.log("✅ Vertical banner uploaded:", verticalBannerUrl);
      }

      // 5c. Update Horizontal Banner items (no file upload, just data)
      if (req.body.horizontalBannerData) {
        try {
          const horizontalBannerItems = JSON.parse(
            req.body.horizontalBannerData
          );
          updateData.horizontalBanner = horizontalBannerItems as any;
          console.log(
            "✅ Horizontal banner items updated:",
            horizontalBannerItems.length
          );
        } catch (e) {
          console.warn("Failed to parse horizontalBannerData");
        }
      }

      // 6. Upload Intro Cover (single file)
      if (files?.introCover && files.introCover[0]) {
        console.log("📤 Uploading intro cover to Supabase...");
        const introCoverUrl = await StorageService.uploadFile(
          files.introCover[0],
          "intro"
        );
        updateData.introCoverUrl = introCoverUrl;
        console.log("✅ Intro cover uploaded:", introCoverUrl);
      }

      // 7. Update text fields (intro headline & content)
      if (req.body.introHeadline !== undefined) {
        updateData.introHeadline = req.body.introHeadline || null;
        console.log("📝 Intro headline updated");
      }

      if (req.body.introContent !== undefined) {
        updateData.introContent = req.body.introContent || null;
        console.log("📝 Intro content updated");
      }

      // 8. Handle theme color if provided
      if (req.body.themeColor !== undefined) {
        updateData.themeColor = req.body.themeColor;
        console.log("🎨 Theme color updated:", req.body.themeColor);
      }

      console.log("💾 Updating store with data:", Object.keys(updateData));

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
          categoryBanners: updatedStore.categoryBanners,
          verticalBanner: updatedStore.verticalBanner,
          horizontalBanner: updatedStore.horizontalBanner,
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
