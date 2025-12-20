"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
// src/services/AuthService.ts
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma_1 = __importDefault(require("../utils/prisma"));
const errorHandler_1 = require("../middlewares/errorHandler");
class AuthService {
    /**
     * Register new customer
     */
    async registerCustomer(data) {
        const { username, email, password, phoneNumber, address } = data;
        console.log("📝 Service: Registering customer:", email);
        // Check if email already exists
        const existing = await prisma_1.default.user.findUnique({ where: { email } });
        if (existing) {
            throw new errorHandler_1.AppError("Email already exists", 400);
        }
        // Hash password
        const passwordHash = await bcryptjs_1.default.hash(password, 10);
        // Create user
        const user = await prisma_1.default.user.create({
            data: {
                username: username || email.split("@")[0],
                email,
                passwordHash,
                phoneNumber,
                address,
                role: "CUSTOMER",
            },
        });
        console.log("✅ Customer registered:", user.email);
        return {
            id: user.id,
            username: user.username,
            email: user.email,
            phoneNumber: user.phoneNumber,
            address: user.address,
            role: user.role,
            createdAt: user.createdAt,
        };
    }
    /**
     * Register new merchant with shop
     */
    async registerMerchant(data) {
        const { username, email, password, shopName } = data;
        console.log("📝 Service: Registering merchant:", { email, shopName });
        // Check if email already exists
        const existing = await prisma_1.default.user.findUnique({ where: { email } });
        if (existing) {
            throw new errorHandler_1.AppError("Email already exists", 400);
        }
        // Generate slug from shopName
        const slug = shopName
            .toLowerCase()
            .replace(/ /g, "-")
            .replace(/[^\w-]+/g, "");
        // Check if slug already exists
        const existingShop = await prisma_1.default.store.findUnique({ where: { slug } });
        if (existingShop) {
            throw new errorHandler_1.AppError(`Shop name "${shopName}" is already taken. Please choose another name.`, 400);
        }
        // Hash password
        const passwordHash = await bcryptjs_1.default.hash(password, 10);
        // Create user + shop in transaction
        const newUser = await prisma_1.default.user.create({
            data: {
                username: username || email.split("@")[0],
                email,
                passwordHash,
                role: "MERCHANT",
                stores: {
                    create: {
                        name: shopName,
                        slug: slug,
                        description: `Welcome to ${shopName}!`,
                    },
                },
            },
            include: { stores: true },
        });
        console.log("✅ Merchant registered:", newUser.email);
        return {
            user: {
                id: newUser.id,
                email: newUser.email,
                username: newUser.username,
                role: newUser.role,
            },
            shop: newUser.stores[0],
        };
    }
    /**
     * Login user
     */
    async login(data) {
        const { email, password } = data;
        console.log("🔐 Service: Login attempt for:", email);
        // Find user with stores
        const user = await prisma_1.default.user.findUnique({
            where: { email },
            include: { stores: true },
        });
        if (!user) {
            throw new errorHandler_1.AppError("Invalid email or password", 401);
        }
        // Verify password
        const isPasswordValid = await bcryptjs_1.default.compare(password, user.passwordHash);
        if (!isPasswordValid) {
            throw new errorHandler_1.AppError("Invalid email or password", 401);
        }
        console.log("✅ User logged in:", user.email, `(${user.stores.length} shops)`);
        // Generate JWT token (simple mock - you should use a proper JWT library in production)
        const token = Buffer.from(JSON.stringify({ userId: user.id, email: user.email, role: user.role })).toString("base64");
        return {
            user: {
                id: user.id,
                email: user.email,
                username: user.username,
                phoneNumber: user.phoneNumber,
                address: user.address,
                role: user.role,
                createdAt: user.createdAt,
            },
            shop: user.stores.length > 0 ? user.stores[0] : null,
            token: token, // ✅ Add token to response
        };
    }
    /**
     * Migrate local users (bulk import)
     */
    async migrateUsers(users) {
        console.log(`📦 Service: Migrating ${users.length} users`);
        const results = [];
        for (const userData of users) {
            try {
                const { email, password, phoneNumber, address } = userData;
                // Skip if email already exists
                const existing = await prisma_1.default.user.findUnique({ where: { email } });
                if (existing) {
                    results.push({ email, status: "skipped", reason: "already exists" });
                    continue;
                }
                // Hash password
                const passwordHash = await bcryptjs_1.default.hash(password, 10);
                // Create user
                const user = await prisma_1.default.user.create({
                    data: {
                        username: email.split("@")[0],
                        email,
                        passwordHash,
                        phoneNumber,
                        address,
                        role: "CUSTOMER",
                    },
                });
                results.push({ email: user.email, status: "created", id: user.id });
            }
            catch (error) {
                results.push({
                    email: userData.email,
                    status: "failed",
                    error: error instanceof Error ? error.message : "Unknown error",
                });
            }
        }
        console.log("✅ Migration completed:", results.length);
        return results;
    }
}
exports.AuthService = AuthService;
exports.default = new AuthService();
