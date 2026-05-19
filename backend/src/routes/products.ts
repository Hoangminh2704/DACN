import { Router } from "express";
import ProductController from "../controllers/ProductController";
import { authenticate } from "../middlewares/authMiddleware";
import { ownershipGuard } from "../middlewares/ownershipGuard";

const router = Router();

router.get("/", ProductController.getProducts);
router.get("/by-ids", ProductController.getProductsByIds);
router.get("/recommend/:id", ProductController.getSimilarProducts);
router.get("/:id", ProductController.getProductById);
router.post(
  "/",
  authenticate,
  ownershipGuard(),
  ProductController.createProduct,
);
router.put(
  "/:id",
  authenticate,
  ownershipGuard(),
  ProductController.updateProduct,
);
router.delete(
  "/:id",
  authenticate,
  ownershipGuard(),
  ProductController.deleteProduct,
);
router.post("/sync", authenticate, ProductController.syncProducts);
router.post("/sync-vector", authenticate, ProductController.syncVector);

export default router;
