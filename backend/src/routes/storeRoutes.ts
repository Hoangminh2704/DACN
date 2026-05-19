import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import StoreController from "../controllers/StoreController";
import { authenticate } from "../middlewares/authMiddleware";

const router = express.Router();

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

const uploadMemory = multer({
  storage: multer.memoryStorage(),
  fileFilter: fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // Max 10MB
});

// Specific routes first (avoid /:slug wildcard)
router.get("/marketplace", StoreController.getMarketplaceStores);
router.get("/settings/:storeId", StoreController.getStoreSettings);
router.patch(
  "/settings/:storeId",
  uploadMemory.fields([
    { name: "logo", maxCount: 1 },
    { name: "banner", maxCount: 1 },
  ]),
  StoreController.updateStoreSettings,
);

router.patch(
  "/appearance/:storeId",
  uploadMemory.fields([
    { name: "logo", maxCount: 1 },
    { name: "favicon", maxCount: 1 },
    { name: "heroBanners", maxCount: 5 },
    { name: "featuredBanner1", maxCount: 1 },
    { name: "featuredBanner2", maxCount: 1 },
    { name: "introCover", maxCount: 1 },
    { name: "introShopImage", maxCount: 1 },
    { name: "introSlideImage1", maxCount: 1 },
    { name: "introSlideImage2", maxCount: 1 },
    { name: "introSlideImage3", maxCount: 1 },
    { name: "categoryBanners", maxCount: 10 },
    { name: "verticalBanner", maxCount: 1 },
    { name: "discountBanner", maxCount: 1 },
    { name: "marketplaceCardBanner", maxCount: 1 },
  ]),
  StoreController.updateAppearance,
);

router.get("/:slug", StoreController.getStoreBySlug);
router.put(
  "/:idOrSlug",
  uploadMemory.fields([
    { name: "logo", maxCount: 1 },
    { name: "banner", maxCount: 1 },
    { name: "marketplaceCardBanner", maxCount: 1 },
  ]),
  StoreController.updateStore,
);

router.get("/:storeId/layout", StoreController.getLayoutConfig);
router.put(
  "/:storeId/layout",
  authenticate,
  StoreController.updateLayoutConfig,
);

router.get("/:storeId/ai-config", StoreController.getAiConfig);
router.put("/:storeId/ai-config", authenticate, StoreController.updateAiConfig);
router.post(
  "/:storeId/cleanup-storage",
  authenticate,
  StoreController.cleanupStorage,
);

export default router;
