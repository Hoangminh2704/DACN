"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isMerchant = exports.isCustomer = exports.authenticate = void 0;
const errorHandler_1 = require("./errorHandler");
/**
 * Middleware to authenticate user from JWT token
 * Extracts userId from Authorization header
 */
const authenticate = (req, res, next) => {
    try {
        // Get token from Authorization header
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            throw new errorHandler_1.AppError("No token provided. Please login first.", 401);
        }
        // Extract token (remove "Bearer " prefix)
        const token = authHeader.substring(7);
        if (!token) {
            throw new errorHandler_1.AppError("Invalid token format", 401);
        }
        // Decode token (simple base64 decode - in production use proper JWT library)
        try {
            const decoded = JSON.parse(Buffer.from(token, "base64").toString("utf-8"));
            // Attach userId and role to request object
            req.userId = decoded.userId;
            req.userRole = decoded.role;
            console.log("✅ Authenticated user:", req.userId, `(${req.userRole})`);
            next();
        }
        catch (decodeError) {
            throw new errorHandler_1.AppError("Invalid or expired token", 401);
        }
    }
    catch (error) {
        next(error);
    }
};
exports.authenticate = authenticate;
/**
 * Middleware to check if user is a CUSTOMER
 */
const isCustomer = (req, res, next) => {
    if (req.userRole !== "CUSTOMER" && req.userRole !== "MERCHANT") {
        return next(new errorHandler_1.AppError("Access denied. Customer privileges required.", 403));
    }
    next();
};
exports.isCustomer = isCustomer;
/**
 * Middleware to check if user is a MERCHANT
 */
const isMerchant = (req, res, next) => {
    if (req.userRole !== "MERCHANT") {
        return next(new errorHandler_1.AppError("Access denied. Merchant privileges required.", 403));
    }
    next();
};
exports.isMerchant = isMerchant;
