"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StoreController = void 0;
const catchAsync_1 = require("../utils/catchAsync");
const StoreService_1 = __importDefault(require("../services/StoreService"));
const StorageService_1 = __importDefault(require("../services/StorageService"));
const axios_1 = __importDefault(require("axios"));
class StoreController {
    constructor() {
        /**
         * GET /api/store/:slug
         * Get store information by slug
         */
        this.getStoreBySlug = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { slug } = req.params;
            const store = await StoreService_1.default.getStoreBySlug(slug);
            // Return simple response (for backward compatibility with Frontend)
            res.json(store);
        });
        /**
         * PUT /api/store/:idOrSlug
         * Update store appearance (with file upload)
         */
        this.updateStore = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { idOrSlug } = req.params;
            const { name, description } = req.body;
            const files = req.files;
            // Prepare update data
            const updateData = { name, description };
            // Handle logo upload - Upload to Supabase
            if (files?.logo && files.logo[0]) {
                console.log("📤 Uploading logo to Supabase...");
                const logoUrl = await StorageService_1.default.uploadFile(files.logo[0], "logos");
                updateData.logoUrl = logoUrl;
                console.log("✅ Logo uploaded to Supabase:", logoUrl);
            }
            // Handle banner upload - Upload to Supabase
            if (files?.banner && files.banner[0]) {
                console.log("📤 Uploading banner to Supabase...");
                const bannerUrl = await StorageService_1.default.uploadFile(files.banner[0], "banners");
                updateData.bannerUrl = bannerUrl;
                console.log("✅ Banner uploaded to Supabase:", bannerUrl);
            }
            const updatedStore = await StoreService_1.default.updateStore(idOrSlug, updateData);
            // Return simple response (for backward compatibility)
            res.json(updatedStore);
        });
        /**
         * GET /api/store/settings/:storeId
         * Get full store settings (including branding, contact info, social links)
         */
        this.getStoreSettings = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { storeId } = req.params;
            const store = (await StoreService_1.default.getStoreById(storeId));
            // Helper function to parse JSON fields
            const parseJsonField = (field) => {
                if (!field)
                    return field;
                if (typeof field === "string") {
                    try {
                        return JSON.parse(field);
                    }
                    catch {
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
                    discountBanner: store.discountBanner,
                    horizontalBanner: parseJsonField(store.horizontalBanner),
                    // Introduction
                    introCoverUrl: store.introCoverUrl,
                    introHeadline: store.introHeadline,
                    introContent: store.introContent,
                    introCoverFeatures: parseJsonField(store.introCoverFeatures),
                    introShopImage: store.introShopImage,
                    introShopTitle: store.introShopTitle,
                    introShopDescription: store.introShopDescription,
                    introFieldDescription: store.introFieldDescription,
                    introFieldItems: parseJsonField(store.introFieldItems),
                    introProcessDescription: store.introProcessDescription,
                    introSlidesDescription: store.introSlidesDescription,
                    introSlides: parseJsonField(store.introSlides),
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
        this.updateStoreSettings = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { storeId } = req.params;
            const { name, description, themeColor, phone, email, address, socialLinks, } = req.body;
            const files = req.files;
            // Prepare update data
            const updateData = {};
            // Basic fields
            if (name !== undefined)
                updateData.name = name;
            if (description !== undefined)
                updateData.description = description;
            if (themeColor !== undefined)
                updateData.themeColor = themeColor;
            if (phone !== undefined)
                updateData.phone = phone || null;
            if (email !== undefined)
                updateData.email = email || null;
            if (address !== undefined)
                updateData.address = address || null;
            // Parse socialLinks if sent as JSON string
            if (socialLinks) {
                try {
                    updateData.socialLinks =
                        typeof socialLinks === "string"
                            ? JSON.parse(socialLinks)
                            : socialLinks;
                }
                catch (error) {
                    console.error("❌ Failed to parse socialLinks:", error);
                }
            }
            // Handle logo upload - Upload to Supabase
            if (files?.logo && files.logo[0]) {
                console.log("📤 Uploading logo to Supabase...");
                const logoUrl = await StorageService_1.default.uploadFile(files.logo[0], "logos");
                updateData.logoUrl = logoUrl;
                console.log("✅ Logo uploaded to Supabase:", logoUrl);
            }
            // Handle banner upload - Upload to Supabase
            if (files?.banner && files.banner[0]) {
                console.log("📤 Uploading banner to Supabase...");
                const bannerUrl = await StorageService_1.default.uploadFile(files.banner[0], "banners");
                updateData.bannerUrl = bannerUrl;
                console.log("✅ Banner uploaded to Supabase:", bannerUrl);
            }
            const updatedStore = await StoreService_1.default.updateStore(storeId, updateData);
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
        this.updateAppearance = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { storeId } = req.params;
            const files = req.files;
            console.log("📦 Appearance update request for store:", storeId);
            console.log("📁 Files received:", Object.keys(files || {}));
            console.log("📝 Body fields:", Object.keys(req.body));
            // Prepare update data
            const updateData = {};
            try {
                // 1. Upload Logo (single file)
                if (files?.logo && files.logo[0]) {
                    console.log("📤 Uploading logo to Supabase...");
                    const logoUrl = await StorageService_1.default.uploadFile(files.logo[0], "logos");
                    updateData.logoUrl = logoUrl;
                    console.log("✅ Logo uploaded:", logoUrl);
                }
                // 2. Upload Favicon (single file)
                if (files?.favicon && files.favicon[0]) {
                    console.log("📤 Uploading favicon to Supabase...");
                    const faviconUrl = await StorageService_1.default.uploadFile(files.favicon[0], "favicons");
                    updateData.faviconUrl = faviconUrl;
                    console.log("✅ Favicon uploaded:", faviconUrl);
                }
                // 3. Handle Hero Banners (slides) - REFACTORED FOR MIXED STATE
                const slidesMetadataJson = req.body.slidesMetadata;
                if (slidesMetadataJson) {
                    try {
                        const slidesMetadata = JSON.parse(slidesMetadataJson);
                        console.log("📋 Received slides metadata:", slidesMetadata.length, "items");
                        // Get current store data
                        const currentStore = (await StoreService_1.default.getStoreById(storeId));
                        const oldHeroBanners = currentStore.heroBanners || [];
                        // Prepare array to hold new file uploads
                        const uploadedFiles = files?.heroBanners || [];
                        let fileIndex = 0;
                        // Reconstruct the final array preserving order
                        const reconstructedBanners = [];
                        for (const item of slidesMetadata) {
                            if (item.type === "new") {
                                // This position needs a NEW file
                                if (fileIndex < uploadedFiles.length) {
                                    const file = uploadedFiles[fileIndex];
                                    const uploadedUrl = await StorageService_1.default.uploadFile(file, "slides");
                                    reconstructedBanners.push(uploadedUrl);
                                    console.log(`✅ Uploaded new slide at index ${item.index}: ${uploadedUrl}`);
                                    fileIndex++;
                                }
                                else {
                                    console.error(`❌ Missing file for index ${item.index}`);
                                }
                            }
                            else if (item.type === "existing") {
                                // This position keeps an EXISTING URL
                                if (item.url) {
                                    reconstructedBanners.push(item.url);
                                    console.log(`♻️  Kept existing slide at index ${item.index}: ${item.url}`);
                                }
                            }
                        }
                        // Delete old files that are no longer in the new array
                        const urlsToDelete = oldHeroBanners.filter((url) => !reconstructedBanners.includes(url));
                        if (urlsToDelete.length > 0) {
                            console.log(`🗑️  Deleting ${urlsToDelete.length} removed slide(s)...`);
                            for (const oldUrl of urlsToDelete) {
                                try {
                                    const exists = await StorageService_1.default.fileExists(oldUrl);
                                    if (exists) {
                                        await StorageService_1.default.deleteFileByUrl(oldUrl);
                                        console.log("✅ Deleted slide:", oldUrl);
                                    }
                                }
                                catch (error) {
                                    console.error("⚠️ Failed to delete slide:", oldUrl, error);
                                }
                            }
                        }
                        updateData.heroBanners = reconstructedBanners;
                        console.log("✅ Final heroBanners array:", reconstructedBanners.length, "slides");
                    }
                    catch (e) {
                        console.error("⚠️ Failed to process slides metadata:", e);
                        throw new Error("Invalid slides metadata format");
                    }
                }
                else if (files?.heroBanners && files.heroBanners.length > 0) {
                    // Fallback: No metadata sent, upload all files as new (replace mode)
                    console.log(`� No metadata - uploading ${files.heroBanners.length} slides as full replace...`);
                    // Delete old slides
                    const currentStore = (await StoreService_1.default.getStoreById(storeId));
                    if (currentStore.heroBanners && currentStore.heroBanners.length > 0) {
                        for (const oldUrl of currentStore.heroBanners) {
                            try {
                                await StorageService_1.default.deleteFileByUrl(oldUrl);
                            }
                            catch (error) {
                                console.error("⚠️ Failed to delete old slide:", oldUrl, error);
                            }
                        }
                    }
                    const heroBannerUrls = await StorageService_1.default.uploadMultipleFiles(files.heroBanners, "slides");
                    updateData.heroBanners = heroBannerUrls;
                    console.log("✅ Uploaded slides (replace mode):", heroBannerUrls.length);
                }
                // 4. Upload Featured Banner 1 (single file)
                if (files?.featuredBanner1 && files.featuredBanner1[0]) {
                    console.log("📤 Uploading featured banner 1 to Supabase...");
                    const bannerUrl = await StorageService_1.default.uploadFile(files.featuredBanner1[0], "banners/featured");
                    updateData.featuredBanner1 = bannerUrl;
                    console.log("✅ Featured banner 1 uploaded:", bannerUrl);
                }
                // 5. Upload Featured Banner 2 (single file)
                if (files?.featuredBanner2 && files.featuredBanner2[0]) {
                    console.log("📤 Uploading featured banner 2 to Supabase...");
                    const bannerUrl = await StorageService_1.default.uploadFile(files.featuredBanner2[0], "banners/featured");
                    updateData.featuredBanner2 = bannerUrl;
                    console.log("✅ Featured banner 2 uploaded:", bannerUrl);
                }
                // 5a. Handle Category Banners - REFACTORED FOR MIXED STATE
                const categoryBannersMetadataJson = req.body.categoryBannersMetadata;
                if (categoryBannersMetadataJson) {
                    try {
                        const categoryBannersMetadata = JSON.parse(categoryBannersMetadataJson);
                        console.log("📋 Received category banners metadata:", categoryBannersMetadata.length, "items");
                        console.log("📋 Full metadata:", JSON.stringify(categoryBannersMetadata, null, 2));
                        // Get current store data
                        const currentStore = (await StoreService_1.default.getStoreById(storeId));
                        const oldCategoryBanners = Array.isArray(currentStore.categoryBanners)
                            ? currentStore.categoryBanners
                            : [];
                        // Prepare array to hold new file uploads
                        const uploadedFiles = files?.categoryBanners || [];
                        let fileIndex = 0;
                        // Reconstruct the final array preserving order
                        const reconstructedBanners = [];
                        for (const item of categoryBannersMetadata) {
                            if (item.type === "new") {
                                // This position needs a NEW file
                                if (fileIndex < uploadedFiles.length) {
                                    const file = uploadedFiles[fileIndex];
                                    const uploadedUrl = await StorageService_1.default.uploadFile(file, "banners/categories");
                                    reconstructedBanners.push({
                                        id: `category-${Date.now()}-${item.index}`,
                                        imageUrl: uploadedUrl,
                                        header: item.header || "",
                                        content: item.content || "",
                                    });
                                    console.log(`✅ Uploaded new category banner at index ${item.index}: ${uploadedUrl}`);
                                    fileIndex++;
                                }
                                else {
                                    console.error(`❌ Missing file for category banner index ${item.index}`);
                                }
                            }
                            else if (item.type === "existing") {
                                // This position keeps an EXISTING banner
                                if (item.imageUrl) {
                                    reconstructedBanners.push({
                                        id: `category-existing-${item.index}`,
                                        imageUrl: item.imageUrl,
                                        header: item.header || "",
                                        content: item.content || "",
                                    });
                                    console.log(`♻️  Kept existing category banner at index ${item.index}: ${item.imageUrl}`);
                                }
                            }
                        }
                        // Delete old files that are no longer in the new array
                        const oldImageUrls = oldCategoryBanners.map((b) => b.imageUrl);
                        const newImageUrls = reconstructedBanners.map((b) => b.imageUrl);
                        const urlsToDelete = oldImageUrls.filter((url) => !newImageUrls.includes(url));
                        if (urlsToDelete.length > 0) {
                            console.log(`🗑️  Deleting ${urlsToDelete.length} removed category banner(s)...`);
                            for (const oldUrl of urlsToDelete) {
                                try {
                                    const exists = await StorageService_1.default.fileExists(oldUrl);
                                    if (exists) {
                                        await StorageService_1.default.deleteFileByUrl(oldUrl);
                                        console.log("✅ Deleted category banner:", oldUrl);
                                    }
                                }
                                catch (error) {
                                    console.error("⚠️ Failed to delete category banner:", oldUrl, error);
                                }
                            }
                        }
                        updateData.categoryBanners = reconstructedBanners;
                        console.log("✅ Final categoryBanners array:", reconstructedBanners.length, "banners");
                    }
                    catch (e) {
                        console.error("⚠️ Failed to process category banners metadata:", e);
                        throw new Error("Invalid category banners metadata format");
                    }
                }
                else if (files?.categoryBanners && files.categoryBanners.length > 0) {
                    // Fallback: No metadata sent, upload all files as new (APPEND mode for backward compatibility)
                    console.log(`📤 No metadata - uploading ${files.categoryBanners.length} category banners as append...`);
                    const categoryBannerUrls = await StorageService_1.default.uploadMultipleFiles(files.categoryBanners, "banners/categories");
                    // Parse metadata from body (old approach)
                    let categoryBannersMetadata = [];
                    if (req.body.categoryBannersData) {
                        try {
                            categoryBannersMetadata = JSON.parse(req.body.categoryBannersData);
                        }
                        catch (e) {
                            console.warn("Failed to parse categoryBannersData, using empty array");
                        }
                    }
                    const newCategoryBanners = categoryBannerUrls.map((imageUrl, index) => ({
                        id: `category-${Date.now()}-${index}`,
                        imageUrl,
                        header: categoryBannersMetadata[index]?.header || "",
                        content: categoryBannersMetadata[index]?.content || "",
                    }));
                    // ALWAYS APPEND category banners (user can add multiple)
                    const currentStore = (await StoreService_1.default.getStoreById(storeId));
                    const existingBanners = Array.isArray(currentStore.categoryBanners)
                        ? currentStore.categoryBanners
                        : [];
                    updateData.categoryBanners = [
                        ...existingBanners,
                        ...newCategoryBanners,
                    ];
                    console.log("✅ Category banners uploaded (append mode):", newCategoryBanners.length, "| Total now:", updateData.categoryBanners.length);
                }
                // 5b. Upload Vertical Banner (single file with metadata)
                if (files?.verticalBanner && files.verticalBanner[0]) {
                    console.log("📤 Uploading vertical banner to Supabase...");
                    const verticalBannerUrl = await StorageService_1.default.uploadFile(files.verticalBanner[0], "banners/vertical");
                    // Parse metadata from body (sent as JSON string)
                    let verticalMetadata = { productName: "", discount: "", ctaText: "" };
                    if (req.body.verticalBannerData) {
                        try {
                            verticalMetadata = JSON.parse(req.body.verticalBannerData);
                        }
                        catch (e) {
                            console.warn("Failed to parse verticalBannerData");
                        }
                    }
                    const verticalBannerData = {
                        imageUrl: verticalBannerUrl,
                        productName: verticalMetadata.productName || "",
                        discount: verticalMetadata.discount || "",
                        ctaText: verticalMetadata.ctaText || "",
                    };
                    updateData.verticalBanner = verticalBannerData;
                    console.log("✅ Vertical banner uploaded:", verticalBannerUrl);
                }
                // 5b-2. Upload Discount Banner (horizontal background for discount section)
                if (files?.discountBanner && files.discountBanner[0]) {
                    console.log("📤 Uploading discount banner to Supabase...");
                    const discountBannerUrl = await StorageService_1.default.uploadFile(files.discountBanner[0], "banners/horizontal");
                    updateData.discountBanner = discountBannerUrl;
                    console.log("✅ Discount banner uploaded:", discountBannerUrl);
                }
                // 5c. Update Horizontal Banner items (no file upload, just data)
                if (req.body.horizontalBannerData) {
                    try {
                        const horizontalBannerItems = JSON.parse(req.body.horizontalBannerData);
                        updateData.horizontalBanner = horizontalBannerItems;
                        console.log("✅ Horizontal banner items updated:", horizontalBannerItems.length);
                    }
                    catch (e) {
                        console.warn("Failed to parse horizontalBannerData");
                    }
                }
                // 6. Upload Intro Cover (single file) - to intro/CoverImage folder
                if (files?.introCover && files.introCover[0]) {
                    console.log("📤 Uploading intro cover to Supabase (intro/CoverImage)...");
                    const introCoverUrl = await StorageService_1.default.uploadFile(files.introCover[0], "intro/CoverImage");
                    updateData.introCoverUrl = introCoverUrl;
                    console.log("✅ Intro cover uploaded:", introCoverUrl);
                }
                // 6b. Upload Intro Shop Image (single file) - to intro/ShopImage folder
                if (files?.introShopImage && files.introShopImage[0]) {
                    console.log("📤 Uploading intro shop image to Supabase (intro/ShopImage)...");
                    const introShopImageUrl = await StorageService_1.default.uploadFile(files.introShopImage[0], "intro/ShopImage");
                    updateData.introShopImage = introShopImageUrl;
                    console.log("✅ Intro shop image uploaded:", introShopImageUrl);
                }
                // 6c. Upload Intro Slide Images (3 files) - to intro/MainProductImage folder
                const slideImageUrls = [];
                for (let i = 1; i <= 3; i++) {
                    const fieldName = `introSlideImage${i}`;
                    if (files?.[fieldName] &&
                        files[fieldName][0]) {
                        console.log(`📤 Uploading intro slide image ${i} to Supabase (intro/MainProductImage)...`);
                        const slideImageUrl = await StorageService_1.default.uploadFile(files[fieldName][0], "intro/MainProductImage");
                        slideImageUrls[i - 1] = slideImageUrl;
                        console.log(`✅ Intro slide image ${i} uploaded:`, slideImageUrl);
                    }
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
                // 7b. Handle introCoverFeatures (JSON array of {icon, text})
                if (req.body.introCoverFeatures !== undefined) {
                    try {
                        const features = typeof req.body.introCoverFeatures === "string"
                            ? JSON.parse(req.body.introCoverFeatures)
                            : req.body.introCoverFeatures;
                        updateData.introCoverFeatures = features;
                        console.log("📝 Intro cover features updated:", features);
                    }
                    catch (e) {
                        console.warn("⚠️ Failed to parse introCoverFeatures:", e);
                    }
                }
                // 7c. Handle intro shop title & description
                if (req.body.introShopTitle !== undefined) {
                    updateData.introShopTitle = req.body.introShopTitle || null;
                    console.log("📝 Intro shop title updated");
                }
                if (req.body.introShopDescription !== undefined) {
                    updateData.introShopDescription = req.body.introShopDescription || null;
                    console.log("📝 Intro shop description updated");
                }
                // 7d. Handle intro field description & items
                if (req.body.introFieldDescription !== undefined) {
                    updateData.introFieldDescription =
                        req.body.introFieldDescription || null;
                    console.log("📝 Intro field description updated");
                }
                if (req.body.introFieldItems !== undefined) {
                    try {
                        const items = typeof req.body.introFieldItems === "string"
                            ? JSON.parse(req.body.introFieldItems)
                            : req.body.introFieldItems;
                        updateData.introFieldItems = items;
                        console.log("📝 Intro field items updated:", items.length, "items");
                    }
                    catch (e) {
                        console.warn("⚠️ Failed to parse introFieldItems:", e);
                    }
                }
                // 7e. Handle intro process description
                if (req.body.introProcessDescription !== undefined) {
                    updateData.introProcessDescription =
                        req.body.introProcessDescription || null;
                    console.log("📝 Intro process description updated");
                }
                // 7f. Handle intro slides description
                if (req.body.introSlidesDescription !== undefined) {
                    updateData.introSlidesDescription =
                        req.body.introSlidesDescription || null;
                    console.log("📝 Intro slides description updated");
                }
                // 7g. Handle intro slides (JSON array with image URLs, title, subtitle)
                if (req.body.introSlides !== undefined || slideImageUrls.length > 0) {
                    try {
                        // Parse existing slides data from request body
                        let slides = req.body.introSlides !== undefined
                            ? typeof req.body.introSlides === "string"
                                ? JSON.parse(req.body.introSlides)
                                : req.body.introSlides
                            : [];
                        // Ensure slides array has 3 items
                        while (slides.length < 3) {
                            slides.push({ image: "", title: "", subtitle: "" });
                        }
                        // Merge uploaded image URLs into slides
                        for (let i = 0; i < slideImageUrls.length; i++) {
                            if (slideImageUrls[i]) {
                                slides[i] = {
                                    ...slides[i],
                                    image: slideImageUrls[i],
                                };
                            }
                        }
                        updateData.introSlides = slides;
                        console.log("📝 Intro slides updated:", slides.length, "slides");
                    }
                    catch (e) {
                        console.warn("⚠️ Failed to parse introSlides:", e);
                    }
                }
                // 8. Handle theme color if provided
                if (req.body.themeColor !== undefined) {
                    updateData.themeColor = req.body.themeColor;
                    console.log("🎨 Theme color updated:", req.body.themeColor);
                }
                console.log("💾 Updating store with data:", Object.keys(updateData));
                // Update store in database
                const updatedStore = (await StoreService_1.default.updateStore(storeId, updateData));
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
                        introCoverFeatures: updatedStore.introCoverFeatures,
                        introShopImage: updatedStore.introShopImage,
                        introShopTitle: updatedStore.introShopTitle,
                        introShopDescription: updatedStore.introShopDescription,
                        introFieldDescription: updatedStore.introFieldDescription,
                        introFieldItems: updatedStore.introFieldItems,
                        introProcessDescription: updatedStore.introProcessDescription,
                        introSlidesDescription: updatedStore.introSlidesDescription,
                        introSlides: updatedStore.introSlides,
                    },
                });
            }
            catch (error) {
                console.error("❌ Appearance update error:", error);
                throw error;
            }
        });
        /**
         * GET /api/stores/:storeId/layout?page=home|about
         * Get store layout configuration for specific page
         */
        this.getLayoutConfig = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { storeId } = req.params;
            const { page } = req.query; // 'home' or 'about'
            // Get store with layout config
            const store = await StoreService_1.default.getStoreById(storeId);
            if (!store) {
                return res.status(404).json({ message: "Store not found" });
            }
            // Default configurations for each page
            const defaultHomeConfig = [
                { id: "slides", name: "Slides (Hero Slider)", visible: true, order: 1 },
                { id: "banner", name: "Banner", visible: true, order: 2 },
                { id: "product", name: "Product Showcase", visible: true, order: 3 },
                {
                    id: "horizontalBanner",
                    name: "Horizontal Banner",
                    visible: true,
                    order: 4,
                },
                {
                    id: "bestSelling",
                    name: "Best Selling Products",
                    visible: true,
                    order: 5,
                },
                { id: "discount", name: "Discount Section", visible: true, order: 6 },
                { id: "role", name: "Role/Team Section", visible: true, order: 7 },
            ];
            const defaultAboutConfig = [
                { id: "aboutBanner", name: "About Banner", visible: true, order: 1 },
                { id: "aboutSystem", name: "About System", visible: true, order: 2 },
                { id: "aboutField", name: "Field Section", visible: true, order: 3 },
                { id: "aboutProcess", name: "Process Section", visible: true, order: 4 },
                { id: "aboutSlides", name: "About Slides", visible: true, order: 5 },
                { id: "discount", name: "Discount Section", visible: true, order: 6 },
                { id: "role", name: "Role/Team Section", visible: true, order: 7 },
            ];
            let layoutConfig;
            if (page === "about") {
                layoutConfig =
                    store.aboutLayoutConfig &&
                        Array.isArray(store.aboutLayoutConfig) &&
                        store.aboutLayoutConfig.length > 0
                        ? store.aboutLayoutConfig
                        : defaultAboutConfig;
            }
            else {
                // Default to home if page not specified or invalid
                layoutConfig =
                    store.homeLayoutConfig &&
                        Array.isArray(store.homeLayoutConfig) &&
                        store.homeLayoutConfig.length > 0
                        ? store.homeLayoutConfig
                        : defaultHomeConfig;
            }
            res.json({
                success: true,
                layoutConfig,
            });
        });
        /**
         * PUT /api/stores/:storeId/layout?page=home|about
         * Update store layout configuration for specific page
         */
        this.updateLayoutConfig = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { storeId } = req.params;
            const { page } = req.query; // 'home' or 'about'
            const { layoutConfig } = req.body;
            // Validate: Check if user owns this store
            const userId = req.userId;
            if (!userId) {
                return res.status(401).json({ message: "Unauthorized" });
            }
            const store = await StoreService_1.default.getStoreById(storeId);
            if (!store) {
                return res.status(404).json({ message: "Store not found" });
            }
            if (store.ownerId !== userId) {
                return res
                    .status(403)
                    .json({ message: "You do not have permission to update this store" });
            }
            // Validate: layoutConfig must be an array
            if (!Array.isArray(layoutConfig)) {
                return res
                    .status(400)
                    .json({ message: "Layout config must be an array" });
            }
            // Validate: each item must have id, name, visible, order
            for (const item of layoutConfig) {
                if (!item.id ||
                    !item.name ||
                    typeof item.visible !== "boolean" ||
                    typeof item.order !== "number") {
                    return res.status(400).json({
                        message: "Each layout item must have: id (string), name (string), visible (boolean), order (number)",
                    });
                }
            }
            // Update layout config based on page
            const updatedStore = await StoreService_1.default.updateLayoutConfig(storeId, layoutConfig, page);
            const configField = page === "about" ? "aboutLayoutConfig" : "homeLayoutConfig";
            res.json({
                success: true,
                message: `Layout configuration updated successfully for ${page || "home"} page`,
                layoutConfig: updatedStore[configField],
            });
        });
        /**
         * POST /api/store/:storeId/cleanup-storage
         * Clean unused files from storage by comparing with current URLs in database
         */
        this.cleanupStorage = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { storeId } = req.params;
            const { folder } = req.body; // Optional: specific folder to clean
            // Validate: Check if user owns this store
            const userId = req.userId;
            if (!userId) {
                return res.status(401).json({ message: "Unauthorized" });
            }
            const store = await StoreService_1.default.getStoreById(storeId);
            if (!store) {
                return res.status(404).json({ message: "Store not found" });
            }
            if (store.ownerId !== userId) {
                return res.status(403).json({
                    message: "You do not have permission to manage this store's storage",
                });
            }
            console.log(`🧹 Starting storage cleanup for store: ${storeId}`);
            const results = {};
            // Define folders and their current URLs from database
            const folderMappings = {
                logos: store.logoUrl ? [store.logoUrl] : [],
                banners: [
                    store.bannerUrl,
                    store.featuredBanner1,
                    store.featuredBanner2,
                    store.discountBanner,
                    ...(store.heroBanners || []),
                ].filter(Boolean),
                intro: [
                    store.introCoverUrl,
                    store.introShopImage,
                    ...(store.introSlides || [])
                        .map((s) => s?.image)
                        .filter(Boolean),
                ].filter(Boolean),
                slides: (store.introSlides || [])
                    .map((s) => s?.image)
                    .filter(Boolean),
            };
            // If specific folder requested, only clean that folder
            if (folder && folderMappings[folder]) {
                const deleted = await StorageService_1.default.cleanUnusedFiles(folder, folderMappings[folder]);
                results[folder] = deleted;
            }
            else {
                // Clean all folders
                for (const [folderName, currentUrls] of Object.entries(folderMappings)) {
                    const deleted = await StorageService_1.default.cleanUnusedFiles(folderName, currentUrls);
                    results[folderName] = deleted;
                }
            }
            const totalDeleted = Object.values(results).reduce((a, b) => a + b, 0);
            console.log(`✅ Storage cleanup complete. Total deleted: ${totalDeleted}`);
            res.json({
                success: true,
                message: `Cleaned up ${totalDeleted} unused files`,
                details: results,
            });
        });
        /**
         * GET /api/store/:storeId/ai-config
         * Get AI chatbot configuration for a store
         */
        this.getAiConfig = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { storeId } = req.params;
            const store = await StoreService_1.default.getStoreById(storeId);
            if (!store) {
                return res.status(404).json({
                    success: false,
                    message: "Store not found",
                });
            }
            res.json({
                success: true,
                data: store.aiConfig || {},
            });
        });
        /**
         * PUT /api/store/:storeId/ai-config
         * Update AI chatbot configuration for a store
         *
         * Body: {
         *   persona: string - AI personality/role description
         *   welcomeMessage: string - Greeting message when customer starts chat
         *   additionalInstructions: string - Extra instructions for the AI
         * }
         */
        this.updateAiConfig = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { storeId } = req.params;
            const { persona, welcomeMessage, additionalInstructions } = req.body;
            console.log(`🤖 Updating AI config for store: ${storeId}`);
            // Build aiConfig object
            const aiConfig = {};
            if (persona !== undefined)
                aiConfig.persona = persona;
            if (welcomeMessage !== undefined)
                aiConfig.welcomeMessage = welcomeMessage;
            if (additionalInstructions !== undefined) {
                aiConfig.additionalInstructions = additionalInstructions;
            }
            // Update store with new aiConfig
            const updatedStore = await StoreService_1.default.updateStore(storeId, { aiConfig });
            // Clear chatbot cache (call chatbot backend)
            try {
                const chatbotUrl = process.env.CHATBOT_API_URL || "http://localhost:8000";
                await axios_1.default.post(`${chatbotUrl}/api/ai-config/clear-cache`, { storeId });
                console.log("✅ Cleared chatbot AI config cache for store:", storeId);
            }
            catch (error) {
                console.warn("⚠️ Could not clear chatbot cache:", error);
            }
            res.json({
                success: true,
                message: "AI configuration updated successfully",
                data: updatedStore.aiConfig,
            });
        });
    }
}
exports.StoreController = StoreController;
exports.default = new StoreController();
