import express from "express";
import CustomerController from "../controllers/CustomerController";

const router = express.Router();

// ==========================================
// ADMIN CUSTOMER MANAGEMENT ROUTES
// ==========================================

// GET /api/customers - Get all customers with pagination
router.get("/", CustomerController.getCustomers);

// GET /api/customers/:id - Get customer detail
router.get("/:id", CustomerController.getCustomerById);

// PATCH /api/customers/:id/status - Update customer status
router.patch("/:id/status", CustomerController.updateCustomerStatus);

export default router;
