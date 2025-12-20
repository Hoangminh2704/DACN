/**
 * Category Routes
 * /api/stores/:storeId/categories
 */

import { Router } from 'express';
import CategoryController from '../controllers/CategoryController';

const router = Router();

// Lấy tất cả categories của 1 shop
router.get('/:storeId/categories', CategoryController.getCategories.bind(CategoryController));

// Lấy 1 category theo ID
router.get('/:storeId/categories/:id', CategoryController.getCategoryById.bind(CategoryController));

// Tạo category mới
router.post('/:storeId/categories', CategoryController.createCategory.bind(CategoryController));

// Cập nhật category
router.put('/:storeId/categories/:id', CategoryController.updateCategory.bind(CategoryController));

// Xóa category
router.delete('/:storeId/categories/:id', CategoryController.deleteCategory.bind(CategoryController));

export default router;
