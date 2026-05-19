import { Router } from "express";
import CategoryController from "../controllers/CategoryController";
import { authenticate } from "../middlewares/authMiddleware";
import { ownershipGuard } from "../middlewares/ownershipGuard";

const router = Router();

router.get("/:storeId/categories", CategoryController.getCategories);
router.get("/:storeId/categories/:id", CategoryController.getCategoryById);
router.post(
  "/:storeId/categories",
  authenticate,
  ownershipGuard(),
  CategoryController.createCategory,
);
router.put(
  "/:storeId/categories/:id",
  authenticate,
  ownershipGuard(),
  CategoryController.updateCategory,
);
router.delete(
  "/:storeId/categories/:id",
  authenticate,
  ownershipGuard(),
  CategoryController.deleteCategory,
);

export default router;
