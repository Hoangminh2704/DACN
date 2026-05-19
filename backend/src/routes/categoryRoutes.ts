/**
 * Category Routes
 * /api/stores/:storeId/categories
 */

import { Router } from 'express';
import CategoryController from '../controllers/CategoryController';
import { authenticate } from '../middlewares/authMiddleware';
import { ownershipGuard } from '../middlewares/ownershipGuard';

const router = Router();

// ===== READ OPERATIONS — Public (storeId from URL param) =====
// GET /api/stores/:storeId/categories
router.get('/:storeId/categories', CategoryController.getCategories);

// GET /api/stores/:storeId/categories/:id
router.get('/:storeId/categories/:id', CategoryController.getCategoryById);

// ===== WRITE OPERATIONS — Protected =====
// POST /api/stores/:storeId/categories
router.post('/:storeId/categories', authenticate, ownershipGuard(), CategoryController.createCategory);

// PUT /api/stores/:storeId/categories/:id
router.put('/:storeId/categories/:id', authenticate, ownershipGuard(), CategoryController.updateCategory);

// DELETE /api/stores/:storeId/categories/:id
router.delete('/:storeId/categories/:id', authenticate, ownershipGuard(), CategoryController.deleteCategory);

export default router;
