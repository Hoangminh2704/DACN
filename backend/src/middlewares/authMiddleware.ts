import { Request, Response, NextFunction } from "express";
import { AppError } from "./errorHandler";

/**
 * Extended Request interface with userId
 */
export interface AuthenticatedRequest extends Request {
  userId?: string;
  userRole?: string;
}

/**
 * Middleware to authenticate user from JWT token
 * Extracts userId from Authorization header
 */
export const authenticate = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new AppError("No token provided. Please login first.", 401);
    }

    // Extract token (remove "Bearer " prefix)
    const token = authHeader.substring(7);

    if (!token) {
      throw new AppError("Invalid token format", 401);
    }

    // Decode token (simple base64 decode - in production use proper JWT library)
    try {
      const decoded = JSON.parse(
        Buffer.from(token, "base64").toString("utf-8")
      );

      // Attach userId and role to request object
      req.userId = decoded.userId;
      req.userRole = decoded.role;

      console.log("✅ Authenticated user:", req.userId, `(${req.userRole})`);

      next();
    } catch (decodeError) {
      throw new AppError("Invalid or expired token", 401);
    }
  } catch (error) {
    next(error);
  }
};

/**
 * Middleware to check if user is a CUSTOMER
 */
export const isCustomer = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  if (req.userRole !== "CUSTOMER" && req.userRole !== "MERCHANT") {
    return next(
      new AppError("Access denied. Customer privileges required.", 403)
    );
  }
  next();
};

/**
 * Middleware to check if user is a MERCHANT
 */
export const isMerchant = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  if (req.userRole !== "MERCHANT") {
    return next(
      new AppError("Access denied. Merchant privileges required.", 403)
    );
  }
  next();
};
