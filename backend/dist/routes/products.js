"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/products.ts - Refactored to use ProductController
const express_1 = require("express");
const ProductController_1 = __importDefault(require("../controllers/ProductController"));
const router = (0, express_1.Router)();
// ===== PRODUCT ROUTES =====
// GET /api/products/by-ids - Get products by IDs (MUST be before /:id)
router.get("/by-ids", ProductController_1.default.getProductsByIds);
// POST /api/products/sync - Sync stock status
router.post("/sync", ProductController_1.default.syncProducts);
// GET /api/products - Get products with filters (storeId, search, type, brand)
router.get("/", ProductController_1.default.getProducts);
// GET /api/products/recommend/:id - Get similar products (MUST be before /:id)
router.get("/recommend/:id", ProductController_1.default.getSimilarProducts);
// GET /api/products/:id - Get product by ID
router.get("/:id", ProductController_1.default.getProductById);
// POST /api/products - Create new product
router.post("/", ProductController_1.default.createProduct);
// PUT /api/products/:id - Update product
router.put("/:id", ProductController_1.default.updateProduct);
// DELETE /api/products/:id - Delete product
router.delete("/:id", ProductController_1.default.deleteProduct);
exports.default = router;
