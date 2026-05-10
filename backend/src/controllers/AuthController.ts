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

    return res.status(201).json({ user });
  });

  /**
   * POST /api/auth/register-merchant
   * Register new merchant with shop
   */
  registerMerchant = catchAsync(async (req: Request, res: Response) => {
    const { username, email, password, shopName } = req.body;

    console.log("Register merchant:", { email, shopName });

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

    return res.status(201).json({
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

    if (!email || !password) {
      return res.status(400).json({
        error: "Missing required fields: email, password",
      });
    }

    const result = await AuthService.login({ email, password });

    return res.json(result);
  });

  /**
   * POST /api/auth/forgot-password
   * Request password reset email
   */
  forgotPassword = catchAsync(async (req: Request, res: Response) => {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        error: "Missing required field: email",
      });
    }

    const result = await AuthService.forgotPassword({ email });

    return res.json(result);
  });

  /**
   * POST /api/auth/reset-password
   * Reset password using token from email
   */
  resetPassword = catchAsync(async (req: Request, res: Response) => {
    const { token, newPassword, confirmPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        error: "Missing required fields: token, newPassword",
      });
    }

    const result = await AuthService.resetPassword({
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
  migrateUsers = catchAsync(async (req: Request, res: Response) => {
    const { users } = req.body;

    if (!Array.isArray(users)) {
      return res.status(400).json({
        error: "Invalid payload. Expected { users: [...] }",
      });
    }

    const results = await AuthService.migrateUsers(users);

    return res.json({
      message: "Migration completed",
      results,
    });
  });
}

export default new AuthController();
