"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const CustomerController_1 = __importDefault(require("../controllers/CustomerController"));
const router = express_1.default.Router();
// ==========================================
// ADMIN CUSTOMER MANAGEMENT ROUTES
// ==========================================
// GET /api/customers - Get all customers with pagination
router.get("/", CustomerController_1.default.getCustomers);
// GET /api/customers/:id - Get customer detail
router.get("/:id", CustomerController_1.default.getCustomerById);
// PATCH /api/customers/:id/status - Update customer status
router.patch("/:id/status", CustomerController_1.default.updateCustomerStatus);
exports.default = router;
