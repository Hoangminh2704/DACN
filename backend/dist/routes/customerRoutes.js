"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const CustomerController_1 = __importDefault(require("../controllers/CustomerController"));
const router = express_1.default.Router();
// Get all customers for a store
router.get("/:storeId/customers", CustomerController_1.default.getCustomers.bind(CustomerController_1.default));
// Get customer details
router.get("/:storeId/customers/:customerId", CustomerController_1.default.getCustomerById.bind(CustomerController_1.default));
exports.default = router;
