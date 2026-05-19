import express from "express";
import AuthController from "../controllers/AuthController";

const router = express.Router();
router.post("/register", AuthController.registerCustomer);
router.post("/register-merchant", AuthController.registerMerchant);
router.post("/login", AuthController.login);
router.post("/forgot-password", AuthController.forgotPassword);
router.post("/reset-password", AuthController.resetPassword);
router.post("/migrate", AuthController.migrateUsers);

export default router;
