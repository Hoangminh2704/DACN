"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = createApp;
// src/app.ts - Express Application Setup
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const path_1 = __importDefault(require("path"));
const errorHandler_1 = require("./middlewares/errorHandler");
// Import routes
const chat_routes_1 = __importDefault(require("./routes/chat.routes"));
const auth_1 = __importDefault(require("./routes/auth"));
const storeRoutes_1 = __importDefault(require("./routes/storeRoutes"));
const products_1 = __importDefault(require("./routes/products"));
const orders_1 = __importDefault(require("./routes/orders"));
const cart_routes_1 = __importDefault(require("./routes/cart.routes"));
const customers_1 = __importDefault(require("./routes/customers"));
const stats_1 = __importDefault(require("./routes/stats"));
const policyRoutes_1 = __importDefault(require("./routes/policyRoutes"));
const categoryRoutes_1 = __importDefault(require("./routes/categoryRoutes"));
const uploadRoutes_1 = __importDefault(require("./routes/uploadRoutes"));
const addressRoutes_1 = __importDefault(require("./routes/addressRoutes"));
const profileRoutes_1 = __importDefault(require("./routes/profileRoutes"));
const recommendationRoutes_1 = __importDefault(require("./routes/recommendationRoutes"));
/**
 * Create and configure Express application
 */
function createApp() {
    const app = (0, express_1.default)();
    // ===== MIDDLEWARE =====
    app.use((0, cors_1.default)());
    app.use(express_1.default.json({ limit: "50mb" })); // Increase limit for large product data with images
    app.use(express_1.default.urlencoded({ limit: "50mb", extended: true }));
    // Serve static files (uploads)
    app.use("/uploads", express_1.default.static(path_1.default.join(__dirname, "../uploads")));
    // ===== ROUTES =====
    // Health check
    app.get("/health", (_req, res) => {
        res.json({ status: "ok", timestamp: new Date().toISOString() });
    });
    // Auth routes
    app.use("/api/auth", auth_1.default);
    // Recommendation engine routes (public, used by chatbot backend)
    app.use("/api/auth", recommendationRoutes_1.default);
    // Store routes
    app.use("/api/store", storeRoutes_1.default);
    // Shop Policy routes
    app.use("/api/stores", policyRoutes_1.default);
    // Category routes
    app.use("/api/stores", categoryRoutes_1.default);
    // Upload routes
    app.use("/api/upload", uploadRoutes_1.default);
    // Product routes
    app.use("/api/products", products_1.default);
    // Order routes
    app.use("/api/orders", orders_1.default);
    // Cart routes
    app.use("/api/cart", cart_routes_1.default);
    // Customer routes (Admin)
    app.use("/api/customers", customers_1.default);
    // Customer Profile routes
    app.use("/api/customer/profile", profileRoutes_1.default);
    // Address routes (Customer addresses)
    app.use("/api/customer/addresses", addressRoutes_1.default);
    // Stats routes (Analytics Dashboard)
    app.use("/api/stats", stats_1.default);
    app.use("/api/chat", chat_routes_1.default);
    // ===== ERROR HANDLERS (MUST BE LAST) =====
    app.use(errorHandler_1.notFoundHandler); // 404 handler
    app.use(errorHandler_1.errorHandler); // Global error handler
    return app;
}
exports.default = createApp;
