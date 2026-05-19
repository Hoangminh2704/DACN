import express from "express";
import OrderController from "../controllers/OrderController";
import { authenticate } from "../middlewares/authMiddleware";
import { ownershipGuard } from "../middlewares/ownershipGuard";

const router = express.Router();

router.get("/my-orders", authenticate, OrderController.getMyOrders);
router.get("/my-orders/:id", authenticate, OrderController.getMyOrderDetail);
router.put(
  "/my-orders/:id/cancel",
  authenticate,
  OrderController.cancelMyOrder,
);
router.get("/", authenticate, ownershipGuard(), OrderController.getOrders);
router.get("/:id", authenticate, OrderController.getOrderById);
router.patch(
  "/:id/status",
  authenticate,
  ownershipGuard(),
  OrderController.updateOrderStatus,
);
router.post("/", OrderController.createOrder);
router.get(
  "/pending-count",
  authenticate,
  ownershipGuard(),
  OrderController.getPendingCount,
);

export default router;
