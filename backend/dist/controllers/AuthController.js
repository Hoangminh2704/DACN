"use strict";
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
            // Validation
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
            res.status(201).json({ user });
        });
        /**
         * POST /api/auth/register-merchant
         * Register new merchant with shop
         */
        this.registerMerchant = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { username, email, password, shopName } = req.body;
            console.log("📝 Controller: Register merchant request:", {
                email,
                shopName,
            });
            // Validation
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
            res.status(201).json({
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
            // Validation
            if (!email || !password) {
                return res.status(400).json({
                    error: "Missing required fields: email, password",
                });
            }
            const result = await AuthService_1.default.login({ email, password });
            res.json(result);
        });
        /**
         * POST /api/auth/migrate
         * Migrate local users
         */
        this.migrateUsers = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const payload = req.body;
            if (!payload || !Array.isArray(payload.users)) {
                return res.status(400).json({
                    error: "Invalid payload. Expected { users: [...] }",
                });
            }
            const results = await AuthService_1.default.migrateUsers(payload.users);
            res.json({
                message: "Migration completed",
                results,
            });
        });
    }
}
exports.AuthController = AuthController;
exports.default = new AuthController();
