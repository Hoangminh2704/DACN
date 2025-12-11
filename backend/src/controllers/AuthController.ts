// src/controllers/AuthController.ts
import { Request, Response } from "express";
import { catchAsync } from "../utils/catchAsync";
import AuthService from "../services/AuthService";

export class AuthController {
  /**
   * POST /api/auth/register
   * Register new customer
   */
  registerCustomer = catchAsync(async (req: Request, res: Response) => {
    const { username, email, password, phoneNumber, address } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        error: "Missing required fields: email, password",
      });
    }

    const user = await AuthService.registerCustomer({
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
  registerMerchant = catchAsync(async (req: Request, res: Response) => {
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

    const result = await AuthService.registerMerchant({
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
  login = catchAsync(async (req: Request, res: Response) => {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        error: "Missing required fields: email, password",
      });
    }

    const result = await AuthService.login({ email, password });

    res.json(result);
  });

  /**
   * POST /api/auth/migrate
   * Migrate local users
   */
  migrateUsers = catchAsync(async (req: Request, res: Response) => {
    const payload = req.body;

    if (!payload || !Array.isArray(payload.users)) {
      return res.status(400).json({
        error: "Invalid payload. Expected { users: [...] }",
      });
    }

    const results = await AuthService.migrateUsers(payload.users);

    res.json({
      message: "Migration completed",
      results,
    });
  });
}

export default new AuthController();
