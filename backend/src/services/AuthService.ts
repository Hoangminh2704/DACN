// src/services/AuthService.ts
import bcrypt from "bcryptjs";
import prisma from "../utils/prisma";
import { AppError } from "../middlewares/errorHandler";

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

export class AuthService {
  /**
   * Register new customer
   */
  async registerCustomer(data: RegisterUserData) {
    const { username, email, password, phoneNumber, address } = data;

    console.log("📝 Service: Registering customer:", email);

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
  async registerMerchant(data: RegisterMerchantData) {
    const { username, email, password, shopName } = data;

    console.log("📝 Service: Registering merchant:", { email, shopName });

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
        400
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
  async login(data: LoginData) {
    const { email, password } = data;

    console.log("🔐 Service: Login attempt for:", email);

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

    console.log(
      "✅ User logged in:",
      user.email,
      `(${user.stores.length} shops)`
    );

    // Generate JWT token (simple mock - you should use a proper JWT library in production)
    const token = Buffer.from(
      JSON.stringify({ userId: user.id, email: user.email, role: user.role })
    ).toString("base64");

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
  async migrateUsers(users: RegisterUserData[]) {
    console.log(`📦 Service: Migrating ${users.length} users`);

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

    console.log("✅ Migration completed:", results.length);
    return results;
  }
}

export default new AuthService();
