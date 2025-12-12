"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StoreController = void 0;
const catchAsync_1 = require("../utils/catchAsync");
const StoreService_1 = __importDefault(require("../services/StoreService"));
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
            // Handle logo upload
            if (files?.logo && files.logo[0]) {
                const logoFile = files.logo[0];
                updateData.logoUrl = `/uploads/stores/${logoFile.filename}`;
                console.log("📷 Logo uploaded:", updateData.logoUrl);
            }
            // Handle banner upload
            if (files?.banner && files.banner[0]) {
                const bannerFile = files.banner[0];
                updateData.bannerUrl = `/uploads/stores/${bannerFile.filename}`;
                console.log("🖼️ Banner uploaded:", updateData.bannerUrl);
            }
            const updatedStore = await StoreService_1.default.updateStore(idOrSlug, updateData);
            // Return simple response (for backward compatibility)
            res.json(updatedStore);
        });
    }
}
exports.StoreController = StoreController;
exports.default = new StoreController();
