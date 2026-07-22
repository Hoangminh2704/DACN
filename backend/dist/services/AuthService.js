"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
// src/services/AuthService.ts
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const crypto_1 = __importDefault(require("crypto"));
const prisma_1 = __importDefault(require("../utils/prisma"));
const errorHandler_1 = require("../middlewares/errorHandler");
const EmailService_1 = __importDefault(require("./EmailService"));
const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;
const hashResetToken = (token) => crypto_1.default.createHash("sha256").update(token).digest("hex");
const buildResetPasswordUrl = (token) => {
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    return `${frontendUrl}/auth/reset-password?token=${encodeURIComponent(token)}`;
};
class AuthService {
    /**
     * Register new customer
     */
    async registerCustomer(data) {
        const { username, email, password, phoneNumber, address } = data;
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
        // Generate JWT token (simple mock - you should use a proper JWT library in production)
        const token = Buffer.from(JSON.stringify({ userId: user.id, email: user.email, role: user.role })).toString("base64");
        return {
            success: true,
            user: {
                id: user.id,
                email: user.email,
                username: user.username,
                phoneNumber: user.phoneNumber,
                address: user.address,
                role: user.role,
                occupation: user.occupation || "",
                interests: user.interests || [],
                createdAt: user.createdAt,
            },
            shop: user.stores.length > 0 ? user.stores[0] : null,
            token: token, // Add token to response
        };
    }
    /**
     * Request password reset email
     */
    async forgotPassword(data) {
        const { email } = data;
        const user = await prisma_1.default.user.findUnique({ where: { email } });
        if (!user) {
            return {
                success: true,
                message: "Nếu email tồn tại trong hệ thống, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu.",
            };
        }
        const rawToken = crypto_1.default.randomBytes(32).toString("hex");
        const tokenHash = hashResetToken(rawToken);
        const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);
        await prisma_1.default.$executeRaw `
      DELETE FROM "PasswordResetToken"
      WHERE "userId" = CAST(${user.id} AS UUID)
    `;
        await prisma_1.default.$executeRaw `
      INSERT INTO "PasswordResetToken" ("id", "userId", "tokenHash", "expiresAt")
      VALUES (${crypto_1.default.randomUUID()}, CAST(${user.id} AS UUID), ${tokenHash}, ${expiresAt})
    `;
        await EmailService_1.default.sendPasswordResetEmail({
            to: user.email,
            username: user.username || user.email.split("@")[0],
            resetUrl: buildResetPasswordUrl(rawToken),
            expiresInMinutes: 30,
        });
        return {
            success: true,
            message: "Nếu email tồn tại trong hệ thống, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu.",
        };
    }
    /**
     * Reset password using a valid token
     */
    async resetPassword(data) {
        const { token, newPassword, confirmPassword } = data;
        if (newPassword.length < 6) {
            throw new errorHandler_1.AppError("Mật khẩu mới phải có ít nhất 6 ký tự", 400);
        }
        if (confirmPassword !== undefined && newPassword !== confirmPassword) {
            throw new errorHandler_1.AppError("Mật khẩu xác nhận không khớp", 400);
        }
        const tokenHash = hashResetToken(token);
        const resetTokens = await prisma_1.default.$queryRaw `
      SELECT "id", "userId"
      FROM "PasswordResetToken"
      WHERE "tokenHash" = ${tokenHash}
        AND "usedAt" IS NULL
        AND "expiresAt" > NOW()
      LIMIT 1
    `;
        const resetToken = resetTokens[0];
        if (!resetToken) {
            throw new errorHandler_1.AppError("Token đặt lại mật khẩu không hợp lệ hoặc đã hết hạn", 400);
        }
        const passwordHash = await bcryptjs_1.default.hash(newPassword, 10);
        await prisma_1.default.$transaction([
            prisma_1.default.user.update({
                where: { id: resetToken.userId },
                data: { passwordHash },
            }),
            prisma_1.default.$executeRaw `
        UPDATE "PasswordResetToken"
        SET "usedAt" = NOW()
        WHERE "id" = ${resetToken.id}
      `,
            prisma_1.default.$executeRaw `
        DELETE FROM "PasswordResetToken"
        WHERE "userId" = CAST(${resetToken.userId} AS UUID)
          AND "id" <> ${resetToken.id}
      `,
        ]);
        return {
            success: true,
            message: "Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.",
        };
    }
    /**
     * Migrate local users (bulk import)
     */
    async migrateUsers(users) {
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
        return results;
    }
}
exports.AuthService = AuthService;
exports.default = new AuthService();
