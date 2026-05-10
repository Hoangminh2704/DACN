// src/routes/storeRoutes.ts
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import StoreController from "../controllers/StoreController";
import { authenticate } from "../middlewares/authMiddleware";

const router = express.Router();

// Multer configuration for file upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "../../uploads/stores");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);

    // Clean filename
    const basename = path
      .basename(file.originalname, ext)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

    cb(null, `${basename}-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (req: any, file: any, cb: any) => {
  const allowedMimes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/svg+xml",
  ];
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Only JPEG, PNG and GIF are allowed."));
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // Max 10MB
});

// Multer memory storage for Supabase uploads (appearance endpoint)
const uploadMemory = multer({
  storage: multer.memoryStorage(),
  fileFilter: fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // Max 10MB
});

// Routes
// Specific routes first (to avoid being caught by /:slug wildcard)
// GET /api/store/marketplace - Public marketplace store list
router.get("/marketplace", StoreController.getMarketplaceStores);

// GET /api/store/settings/:storeId - Get full store settings
router.get("/settings/:storeId", StoreController.getStoreSettings);

// PATCH /api/store/settings/:storeId - Update store settings (Supabase)
router.patch(
  "/settings/:storeId",
  uploadMemory.fields([
    { name: "logo", maxCount: 1 },
    { name: "banner", maxCount: 1 },
  ]),
  StoreController.updateStoreSettings,
);

// PATCH /api/store/appearance/:storeId - Update appearance with Supabase Storage
router.patch(
  "/appearance/:storeId",
  uploadMemory.fields([
    { name: "logo", maxCount: 1 },
    { name: "favicon", maxCount: 1 },
    { name: "heroBanners", maxCount: 5 },
    { name: "featuredBanner1", maxCount: 1 },
    { name: "featuredBanner2", maxCount: 1 },
    { name: "introCover", maxCount: 1 },
    { name: "introShopImage", maxCount: 1 }, // NEW: Shop image for About System
    { name: "introSlideImage1", maxCount: 1 }, // NEW: Slide image 1 for MainProductImage
    { name: "introSlideImage2", maxCount: 1 }, // NEW: Slide image 2 for MainProductImage
    { name: "introSlideImage3", maxCount: 1 }, // NEW: Slide image 3 for MainProductImage
    { name: "categoryBanners", maxCount: 10 }, // NEW: Category banners (multiple)
    { name: "verticalBanner", maxCount: 1 }, // NEW: Vertical banner (product sidebar)
    { name: "discountBanner", maxCount: 1 }, // NEW: Discount banner (horizontal background)
    { name: "marketplaceCardBanner", maxCount: 1 }, // NEW: Marketplace card banner image
  ]),
  StoreController.updateAppearance,
);

// Generic routes (these should come last)
router.get("/:slug", StoreController.getStoreBySlug);

// PUT /api/store/:idOrSlug - Legacy update endpoint (Supabase)
router.put(
  "/:idOrSlug",
  uploadMemory.fields([
    { name: "logo", maxCount: 1 },
    { name: "banner", maxCount: 1 },
    { name: "marketplaceCardBanner", maxCount: 1 },
  ]),
  StoreController.updateStore,
);

// Layout configuration routes
// GET /api/stores/:storeId/layout - Get layout configuration
router.get("/:storeId/layout", StoreController.getLayoutConfig);

// PUT /api/stores/:storeId/layout - Update layout configuration (protected)
router.put(
  "/:storeId/layout",
  authenticate,
  StoreController.updateLayoutConfig,
);

// AI Chatbot configuration routes
// GET /api/store/:storeId/ai-config - Get AI config
router.get("/:storeId/ai-config", StoreController.getAiConfig);

// PUT /api/store/:storeId/ai-config - Update AI config (protected)
router.put("/:storeId/ai-config", authenticate, StoreController.updateAiConfig);

// POST /api/store/:storeId/cleanup-storage - Cleanup unused storage files (protected)
router.post(
  "/:storeId/cleanup-storage",
  authenticate,
  StoreController.cleanupStorage,
);

export default router;
