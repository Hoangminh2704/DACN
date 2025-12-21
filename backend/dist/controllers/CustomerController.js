"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const CustomerService_1 = __importDefault(require("../services/CustomerService"));
const catchAsync_1 = require("../utils/catchAsync");
class CustomerController {
    constructor() {
        /**
         * GET /api/customers
         * Get all customers with pagination and search
         */
        this.getCustomers = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { page = "1", limit = "10", search = "", status, storeId, } = req.query;
            // Validate storeId is provided
            if (!storeId) {
                return res.status(400).json({
                    success: false,
                    error: "storeId is required",
                });
            }
            console.log(`📥 [CustomerController] GET /api/customers`, {
                page,
                limit,
                search,
                status,
                storeId,
            });
            const result = await CustomerService_1.default.getCustomers({
                page: parseInt(page),
                limit: parseInt(limit),
                search: search || undefined,
                status,
                storeId, // Pass storeId to service
            });
            res.json({
                success: true,
                ...result,
            });
        });
        /**
         * GET /api/customers/:id
         * Get customer detail by ID
         */
        this.getCustomerById = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { id } = req.params;
            console.log(`📥 [CustomerController] GET /api/customers/${id}`);
            const customer = await CustomerService_1.default.getCustomerById(id);
            res.json({
                success: true,
                customer,
            });
        });
        /**
         * PATCH /api/customers/:id/status
         * Update customer status (Block/Unblock)
         */
        this.updateCustomerStatus = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { id } = req.params;
            const { status } = req.body;
            console.log(`📥 [CustomerController] PATCH /api/customers/${id}/status`, status);
            if (!status || !["ACTIVE", "BLOCKED"].includes(status)) {
                return res.status(400).json({
                    success: false,
                    error: "Invalid status. Must be ACTIVE or BLOCKED",
                });
            }
            const result = await CustomerService_1.default.updateCustomerStatus(id, status);
            res.json(result);
        });
    }
}
exports.default = new CustomerController();
