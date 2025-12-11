// src/utils/catchAsync.ts
import { Request, Response, NextFunction } from "express";

/**
 * Wrapper for async route handlers
 * Catches errors and passes them to error handling middleware
 */

type AsyncHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<any>;

export const catchAsync = (fn: AsyncHandler) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
