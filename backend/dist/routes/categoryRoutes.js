"use strict";
/**
 * Category Routes
 * /api/stores/:storeId/categories
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const CategoryController_1 = __importDefault(require("../controllers/CategoryController"));
const router = (0, express_1.Router)();
// Lấy tất cả categories của 1 shop
router.get('/:storeId/categories', CategoryController_1.default.getCategories.bind(CategoryController_1.default));
// Lấy 1 category theo ID
router.get('/:storeId/categories/:id', CategoryController_1.default.getCategoryById.bind(CategoryController_1.default));
// Tạo category mới
router.post('/:storeId/categories', CategoryController_1.default.createCategory.bind(CategoryController_1.default));
// Cập nhật category
router.put('/:storeId/categories/:id', CategoryController_1.default.updateCategory.bind(CategoryController_1.default));
// Xóa category
router.delete('/:storeId/categories/:id', CategoryController_1.default.deleteCategory.bind(CategoryController_1.default));
exports.default = router;
