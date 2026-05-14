// src/services/AuthService.ts
import bcrypt from "bcryptjs";
import crypto from "crypto";
import prisma from "../utils/prisma";
import { AppError } from "../middlewares/errorHandler";
import EmailService from "./EmailService";

interface RegisterUserData {
  username?: string;
  email: string;
  password: string;
  phoneNumber?: string;
  address?: string;
}

interface RegisterMerchantData {
  username?: string;
  email: string;
  password: string;
  shopName: string;
}

interface LoginData {
  email: string;
  password: string;
}

interface ForgotPasswordData {
  email: string;
}

interface ResetPasswordData {
  token: string;
  newPassword: string;
  confirmPassword?: string;
}

const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;

const hashResetToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");

const buildResetPasswordUrl = (token: string) => {
  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  return `${frontendUrl}/auth/reset-password?token=${encodeURIComponent(token)}`;
};

interface ResetTokenRow {
  id: string;
  userId: string;
}

export class AuthService {
  /**
   * Register new customer
   */
  async registerCustomer(data: RegisterUserData) {
    const { username, email, password, phoneNumber, address } = data;

    // Check if email already exists
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new AppError("Email already exists", 400);
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user
    const user = await prisma.user.create({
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
  async registerMerchant(data: RegisterMerchantData) {
    const { username, email, password, shopName } = data;
    // Check if email already exists
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new AppError("Email already exists", 400);
    }

    // Generate slug from shopName
    const slug = shopName
      .toLowerCase()
      .replace(/ /g, "-")
      .replace(/[^\w-]+/g, "");

    // Check if slug already exists
    const existingShop = await prisma.store.findUnique({ where: { slug } });
    if (existingShop) {
      throw new AppError(
        `Shop name "${shopName}" is already taken. Please choose another name.`,
        400,
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user + shop in transaction
    const newUser = await prisma.user.create({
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
  async login(data: LoginData) {
    const { email, password } = data;

    // Find user with stores
    const user = await prisma.user.findUnique({
      where: { email },
      include: { stores: true },
    });

    if (!user) {
      throw new AppError("Invalid email or password", 401);
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new AppError("Invalid email or password", 401);
    }

    // Generate JWT token (simple mock - you should use a proper JWT library in production)
    const token = Buffer.from(
      JSON.stringify({ userId: user.id, email: user.email, role: user.role }),
    ).toString("base64");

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
  async forgotPassword(data: ForgotPasswordData) {
    const { email } = data;

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return {
        success: true,
        message:
          "Nếu email tồn tại trong hệ thống, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu.",
      };
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = hashResetToken(rawToken);
    const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);

    await prisma.$executeRaw`
      DELETE FROM "PasswordResetToken"
      WHERE "userId" = CAST(${user.id} AS UUID)
    `;

    await prisma.$executeRaw`
      INSERT INTO "PasswordResetToken" ("id", "userId", "tokenHash", "expiresAt")
      VALUES (${crypto.randomUUID()}, CAST(${user.id} AS UUID), ${tokenHash}, ${expiresAt})
    `;

    await EmailService.sendPasswordResetEmail({
      to: user.email,
      username: user.username || user.email.split("@")[0],
      resetUrl: buildResetPasswordUrl(rawToken),
      expiresInMinutes: 30,
    });

    return {
      success: true,
      message:
        "Nếu email tồn tại trong hệ thống, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu.",
    };
  }

  /**
   * Reset password using a valid token
   */
  async resetPassword(data: ResetPasswordData) {
    const { token, newPassword, confirmPassword } = data;

    if (newPassword.length < 6) {
      throw new AppError("Mật khẩu mới phải có ít nhất 6 ký tự", 400);
    }

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      throw new AppError("Mật khẩu xác nhận không khớp", 400);
    }

    const tokenHash = hashResetToken(token);
    const resetTokens = await prisma.$queryRaw<ResetTokenRow[]>`
      SELECT "id", "userId"
      FROM "PasswordResetToken"
      WHERE "tokenHash" = ${tokenHash}
        AND "usedAt" IS NULL
        AND "expiresAt" > NOW()
      LIMIT 1
    `;

    const resetToken = resetTokens[0];

    if (!resetToken) {
      throw new AppError(
        "Token đặt lại mật khẩu không hợp lệ hoặc đã hết hạn",
        400,
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash },
      }),
      prisma.$executeRaw`
        UPDATE "PasswordResetToken"
        SET "usedAt" = NOW()
        WHERE "id" = ${resetToken.id}
      `,
      prisma.$executeRaw`
        DELETE FROM "PasswordResetToken"
        WHERE "userId" = CAST(${resetToken.userId} AS UUID)
          AND "id" <> ${resetToken.id}
      `,
    ]);

    return {
      success: true,
      message:
        "Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.",
    };
  }

  /**
   * Migrate local users (bulk import)
   */
  async migrateUsers(users: RegisterUserData[]) {
    const results: any[] = [];

    for (const userData of users) {
      try {
        const { email, password, phoneNumber, address } = userData;

        // Skip if email already exists
        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) {
          results.push({ email, status: "skipped", reason: "already exists" });
          continue;
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Create user
        const user = await prisma.user.create({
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
      } catch (error) {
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

export default new AuthService();
