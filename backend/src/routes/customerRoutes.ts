import express from "express";
import CustomerController from "../controllers/CustomerController";

const router = express.Router();

router.get(
  "/:storeId/customers",
  CustomerController.getCustomers.bind(CustomerController),
);

router.get(
  "/:storeId/customers/:customerId",
  CustomerController.getCustomerById.bind(CustomerController),
);

export default router;
