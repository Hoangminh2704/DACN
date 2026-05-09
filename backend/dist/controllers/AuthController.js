"use strict";
// src/controllers/AuthController.ts
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const catchAsync_1 = require("../utils/catchAsync");
const AuthService_1 = __importDefault(require("../services/AuthService"));
class AuthController {
    constructor() {
        /**
         * POST /api/auth/register
         * Register new customer
         */
        this.registerCustomer = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { username, email, password, phoneNumber, address } = req.body;
            if (!email || !password) {
                return res.status(400).json({
                    error: "Missing required fields: email, password",
                });
            }
            const user = await AuthService_1.default.registerCustomer({
                username,
                email,
                password,
                phoneNumber,
                address,
            });
            return res.status(201).json({ user });
        });
        /**
         * POST /api/auth/register-merchant
         * Register new merchant with shop
         */
        this.registerMerchant = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { username, email, password, shopName } = req.body;
            console.log("Register merchant:", { email, shopName });
            if (!email || !password || !shopName) {
                return res.status(400).json({
                    error: "Missing required fields: email, password, shopName",
                });
            }
            const result = await AuthService_1.default.registerMerchant({
                username,
                email,
                password,
                shopName,
            });
            return res.status(201).json({
                message: "Merchant registered successfully",
                ...result,
            });
        });
        /**
         * POST /api/auth/login
         * User login
         */
        this.login = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { email, password } = req.body;
            if (!email || !password) {
                return res.status(400).json({
                    error: "Missing required fields: email, password",
                });
            }
            const result = await AuthService_1.default.login({ email, password });
            return res.json(result);
        });
        /**
         * POST /api/auth/forgot-password
         * Request password reset email
         */
        this.forgotPassword = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { email } = req.body;
            if (!email) {
                return res.status(400).json({
                    error: "Missing required field: email",
                });
            }
            const result = await AuthService_1.default.forgotPassword({ email });
            return res.json(result);
        });
        /**
         * POST /api/auth/reset-password
         * Reset password using token from email
         */
        this.resetPassword = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { token, newPassword, confirmPassword } = req.body;
            if (!token || !newPassword) {
                return res.status(400).json({
                    error: "Missing required fields: token, newPassword",
                });
            }
            const result = await AuthService_1.default.resetPassword({
                token,
                newPassword,
                confirmPassword,
            });
            return res.json(result);
        });
        /**
         * POST /api/auth/migrate
         * Migrate local users
         */
        this.migrateUsers = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { users } = req.body;
            if (!Array.isArray(users)) {
                return res.status(400).json({
                    error: "Invalid payload. Expected { users: [...] }",
                });
            }
            const results = await AuthService_1.default.migrateUsers(users);
            return res.json({
                message: "Migration completed",
                results,
            });
        });
    }
}
exports.AuthController = AuthController;
exports.default = new AuthController();
