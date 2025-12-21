import express from "express";
import CustomerController from "../controllers/CustomerController";

const router = express.Router();

// Get all customers for a store
router.get("/:storeId/customers", CustomerController.getCustomers.bind(CustomerController));

// Get customer details
router.get("/:storeId/customers/:customerId", CustomerController.getCustomerById.bind(CustomerController));

export default router;
