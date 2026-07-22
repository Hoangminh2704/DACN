// src/routes/auth.ts - Authentication routes
import express from "express";
import AuthController from "../controllers/AuthController";

const router = express.Router();

// ===== AUTH ROUTES =====

// POST /api/auth/register - Register new customer
router.post("/register", AuthController.registerCustomer);

// POST /api/auth/register-merchant - Register new merchant with shop
router.post("/register-merchant", AuthController.registerMerchant);

// POST /api/auth/login - User login
router.post("/login", AuthController.login);

// POST /api/auth/forgot-password - Request password reset email
router.post("/forgot-password", AuthController.forgotPassword);

// POST /api/auth/reset-password - Reset password with token
router.post("/reset-password", AuthController.resetPassword);

// POST /api/auth/migrate - Migrate local users (bulk import)
router.post("/migrate", AuthController.migrateUsers);

export default router;
