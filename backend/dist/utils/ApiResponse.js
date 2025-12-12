"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiResponse = void 0;
class ApiResponse {
    /**
     * Send success response
     */
    static success(res, data, message, statusCode = 200) {
        const response = {
            success: true,
            data,
            ...(message && { message }),
        };
        return res.status(statusCode).json(response);
    }
    /**
     * Send error response
     */
    static error(res, error, statusCode = 500, message, stack) {
        const response = {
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
    static simple(res, data, statusCode = 200) {
        return res.status(statusCode).json(data);
    }
}
exports.ApiResponse = ApiResponse;
