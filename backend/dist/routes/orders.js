"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/orders.ts - Refactored to use OrderController
const express_1 = __importDefault(require("express"));
const OrderController_1 = __importDefault(require("../controllers/OrderController"));
const router = express_1.default.Router();
// ===== ORDER ROUTES =====
// POST /api/orders - Create new order
router.post("/", OrderController_1.default.createOrder);
// GET /api/orders - Get orders by storeId
router.get("/", OrderController_1.default.getOrders);
// GET /api/orders/:id - Get order by ID
router.get("/:id", OrderController_1.default.getOrderById);
// PATCH /api/orders/:id/status - Update order status
router.patch("/:id/status", OrderController_1.default.updateOrderStatus);
exports.default = router;
