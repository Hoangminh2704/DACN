// src/routes/products.ts
import { Router } from "express";
import ProductController from "../controllers/ProductController";
import { authenticate } from "../middlewares/authMiddleware";
import { ownershipGuard } from "../middlewares/ownershipGuard";

const router = Router();

// ===== READ OPERATIONS — Public (storeId in query) =====
// GET /api/products - Get products with filters
router.get("/", ProductController.getProducts);

// GET /api/products/by-ids - Get products by IDs (MUST be before /:id)
router.get("/by-ids", ProductController.getProductsByIds);

// GET /api/products/recommend/:id - Get similar products (MUST be before /:id)
router.get("/recommend/:id", ProductController.getSimilarProducts);

// GET /api/products/:id - Get product by ID
router.get("/:id", ProductController.getProductById);

// ===== WRITE OPERATIONS — Protected (authenticate + ownership) =====

// POST /api/products - Create new product
router.post("/", authenticate, ownershipGuard(), ProductController.createProduct);

// PUT /api/products/:id - Update product
router.put("/:id", authenticate, ownershipGuard(), ProductController.updateProduct);

// DELETE /api/products/:id - Delete product
router.delete("/:id", authenticate, ownershipGuard(), ProductController.deleteProduct);

// ===== ADMIN OPERATIONS =====

// POST /api/products/sync - Sync stock status (admin only)
router.post("/sync", authenticate, ProductController.syncProducts);

// POST /api/products/sync-vector - Sync products to Qdrant Vector DB
router.post("/sync-vector", authenticate, ProductController.syncVector);

export default router;
