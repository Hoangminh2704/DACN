// src/routes/products.ts - Refactored to use ProductController
import { Router } from "express";
import ProductController from "../controllers/ProductController";

const router = Router();

// ===== PRODUCT ROUTES =====

// GET /api/products/by-ids - Get products by IDs (MUST be before /:id)
router.get("/by-ids", ProductController.getProductsByIds);

// POST /api/products/sync - Sync stock status
router.post("/sync", ProductController.syncProducts);

// GET /api/products - Get products with filters (storeId, search, type, brand)
router.get("/", ProductController.getProducts);

// GET /api/products/recommend/:id - Get similar products (MUST be before /:id)
router.get("/recommend/:id", ProductController.getSimilarProducts);

// GET /api/products/:id - Get product by ID
router.get("/:id", ProductController.getProductById);

// POST /api/products - Create new product
router.post("/", ProductController.createProduct);

// PUT /api/products/:id - Update product
router.put("/:id", ProductController.updateProduct);

// DELETE /api/products/:id - Delete product
router.delete("/:id", ProductController.deleteProduct);

export default router;
