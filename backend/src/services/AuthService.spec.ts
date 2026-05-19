import bcrypt from "bcryptjs";
import AuthService from "./AuthService";
import { AppError } from "../middlewares/errorHandler";
import prisma from "../utils/prisma";

var mockEmailService = {
  sendPasswordResetEmail: jest.fn(),
};

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    store: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn(),
    $executeRaw: jest.fn(),
    $queryRaw: jest.fn(),
  },
}));
jest.mock("./EmailService", () => ({
  __esModule: true,
  default: mockEmailService,
}));
jest.mock("bcryptjs", () => ({
  __esModule: true,
  default: {
    hash: jest.fn(),
    compare: jest.fn(),
  },
}));

describe("AuthService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("registers a customer", async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
    (bcrypt.hash as jest.Mock).mockResolvedValue("hashed-password");
    (prisma.user.create as jest.Mock).mockResolvedValue({
      id: "user-1",
      username: "Alice",
      email: "alice@example.com",
      phoneNumber: "0123456789",
      address: "HCMC",
      role: "CUSTOMER",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    });

    const result = await AuthService.registerCustomer({
      username: "Alice",
      email: "alice@example.com",
      password: "secret123",
      phoneNumber: "0123456789",
      address: "HCMC",
    });

    expect(result).toEqual({
      id: "user-1",
      username: "Alice",
      email: "alice@example.com",
      phoneNumber: "0123456789",
      address: "HCMC",
      role: "CUSTOMER",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    });
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        username: "Alice",
        email: "alice@example.com",
        passwordHash: "hashed-password",
        phoneNumber: "0123456789",
        address: "HCMC",
        role: "CUSTOMER",
      }),
    });
  });

  it("rejects duplicate customer email", async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: "existing-user",
    });

    await expect(
      AuthService.registerCustomer({
        email: "alice@example.com",
        password: "secret123",
      }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it("registers a merchant with a generated slug", async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
    (prisma.store.findUnique as jest.Mock).mockResolvedValue(null);
    (bcrypt.hash as jest.Mock).mockResolvedValue("merchant-hash");
    (prisma.user.create as jest.Mock).mockResolvedValue({
      id: "merchant-1",
      email: "merchant@example.com",
      username: "merchant",
      role: "MERCHANT",
      stores: [
        {
          id: "store-1",
          name: "My Shop",
          slug: "my-shop",
        },
      ],
    });

    const result = await AuthService.registerMerchant({
      username: "merchant",
      email: "merchant@example.com",
      password: "secret123",
      shopName: "My Shop",
    });

    expect(result.shop.slug).toBe("my-shop");
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        username: "merchant",
        email: "merchant@example.com",
        passwordHash: "merchant-hash",
        role: "MERCHANT",
        stores: {
          create: {
            name: "My Shop",
            slug: "my-shop",
            description: "Welcome to My Shop!",
          },
        },
      }),
      include: { stores: true },
    });
  });

  it("logs a user in and returns a token", async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: "user-1",
      email: "alice@example.com",
      username: "Alice",
      passwordHash: "hashed-password",
      phoneNumber: "0123456789",
      address: "HCMC",
      role: "CUSTOMER",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      stores: [{ id: "store-1", slug: "my-shop" }],
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    const result = await AuthService.login({
      email: "alice@example.com",
      password: "secret123",
    });

    expect(result.user.email).toBe("alice@example.com");
    expect(result.shop?.slug).toBe("my-shop");
    expect(typeof result.token).toBe("string");
  });

  it("rejects invalid login credentials", async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: "user-1",
      email: "alice@example.com",
      passwordHash: "hashed-password",
      stores: [],
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    await expect(
      AuthService.login({
        email: "alice@example.com",
        password: "wrong-password",
      }),
    ).rejects.toMatchObject({ message: "Invalid email or password" });
  });

  it("migrates users with mixed outcomes", async () => {
    (prisma.user.findUnique as jest.Mock)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: "existing-user" })
      .mockResolvedValueOnce(null);
    (bcrypt.hash as jest.Mock).mockResolvedValue("hashed-password");
    (prisma.user.create as jest.Mock)
      .mockResolvedValueOnce({ id: "created-1", email: "new@example.com" })
      .mockRejectedValueOnce(new Error("create failed"));

    const results = await AuthService.migrateUsers([
      { email: "new@example.com", password: "secret123" },
      { email: "existing@example.com", password: "secret123" },
      { email: "broken@example.com", password: "secret123" },
    ]);

    expect(results).toEqual([
      { email: "new@example.com", status: "created", id: "created-1" },
      {
        email: "existing@example.com",
        status: "skipped",
        reason: "already exists",
      },
      {
        email: "broken@example.com",
        status: "failed",
        error: "create failed",
      },
    ]);
  });
});
