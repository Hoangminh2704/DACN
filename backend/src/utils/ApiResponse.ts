// src/utils/ApiResponse.ts
import { Response } from "express";

/**
 * Standardized API Response Format
 */

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: string;
  message?: string;
  stack?: string;
}

export class ApiResponse {
  /**
   * Send success response
   */
  static success<T>(
    res: Response,
    data: T,
    message?: string,
    statusCode = 200
  ) {
    const response: ApiSuccessResponse<T> = {
      success: true,
      data,
      ...(message && { message }),
    };
    return res.status(statusCode).json(response);
  }

  /**
   * Send error response
   */
  static error(
    res: Response,
    error: string,
    statusCode = 500,
    message?: string,
    stack?: string
  ) {
    const response: ApiErrorResponse = {
      success: false,
      error,
      ...(message && { message }),
      ...(process.env.NODE_ENV === "development" && stack && { stack }),
    };
    return res.status(statusCode).json(response);
  }

  /**
   * Send simple data (for backward compatibility)
   * Just returns the data directly (like old routes)
   */
  static simple<T>(res: Response, data: T, statusCode = 200) {
    return res.status(statusCode).json(data);
  }
}
