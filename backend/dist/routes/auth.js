"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/auth.ts - Authentication routes
const express_1 = __importDefault(require("express"));
const AuthController_1 = __importDefault(require("../controllers/AuthController"));
const router = express_1.default.Router();
// ===== AUTH ROUTES =====
// POST /api/auth/register - Register new customer
router.post("/register", AuthController_1.default.registerCustomer);
// POST /api/auth/register-merchant - Register new merchant with shop
router.post("/register-merchant", AuthController_1.default.registerMerchant);
// POST /api/auth/login - User login
router.post("/login", AuthController_1.default.login);
// POST /api/auth/forgot-password - Request password reset email
router.post("/forgot-password", AuthController_1.default.forgotPassword);
// POST /api/auth/reset-password - Reset password with token
router.post("/reset-password", AuthController_1.default.resetPassword);
// POST /api/auth/migrate - Migrate local users (bulk import)
router.post("/migrate", AuthController_1.default.migrateUsers);
exports.default = router;
