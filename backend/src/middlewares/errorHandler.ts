// src/middlewares/errorHandler.ts
import { Request, Response, NextFunction } from "express";
import { Prisma } from "@prisma/client";

/**
 * Custom Application Error Class
 */
export class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number = 500,
    public isOperational: boolean = true
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Global Error Handling Middleware
 */
export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error("❌ ERROR:", err);

  // Default error values
  let statusCode = 500;
  let message = "Internal Server Error";
  let error = err.message;

  // Handle custom AppError
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    error = err.message;
  }

  // Handle Prisma errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    statusCode = 400;

    switch (err.code) {
      case "P2002":
        message = "Duplicate entry. This record already exists.";
        error = `Unique constraint failed on ${(err.meta?.target as string[])?.join(", ")}`;
        break;
      case "P2025":
        message = "Record not found.";
        error = "The requested resource does not exist.";
        statusCode = 404;
        break;
      case "P2003":
        message = "Foreign key constraint failed.";
        error = "Invalid reference to related record.";
        break;
      default:
        message = "Database error.";
        error = err.message;
    }
  }

  // Handle Prisma validation errors
  if (err instanceof Prisma.PrismaClientValidationError) {
    statusCode = 400;
    message = "Invalid data provided.";
    error = "Validation error in database operation.";
  }

  // Handle Multer errors (file upload)
  if (err.name === "MulterError") {
    statusCode = 400;
    message = "File upload error.";
    error = err.message;
  }

  // Send error response
  res.status(statusCode).json({
    success: false,
    error: error,
    message: message,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

/**
 * 404 Not Found Handler
 */
export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: "Route not found",
    message: `Cannot ${req.method} ${req.path}`,
  });
};
