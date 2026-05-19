import { Router } from "express";
import { CartController } from "../controllers/CartController";
import { authenticate } from "../middlewares/authMiddleware";

const router = Router();

// All cart routes require authentication
router.use(authenticate);
router.get("/", CartController.getCart);
router.get("/full", CartController.getFullCart);
router.get("/count", CartController.getCartCount);
router.post("/", CartController.addToCart);
router.post("/sync", CartController.syncCart);
router.patch("/:itemId", CartController.updateQuantity);
router.delete("/:itemId", CartController.removeItem);
router.delete("/clear", CartController.clearCart);
router.delete("/clear/:storeId", CartController.clearCartByStore);
export default router;
