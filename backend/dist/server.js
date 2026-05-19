"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/server.ts - Server Entry Point
const dotenv_1 = require("dotenv");
const path_1 = __importDefault(require("path"));
// Load .env from the same directory as this file (always resolves correctly)
(0, dotenv_1.config)({ path: path_1.default.resolve(__dirname, "../.env") });
const app_1 = __importDefault(require("./app"));
const prisma_1 = __importDefault(require("./utils/prisma"));
const QdrantVectorService_1 = __importDefault(require("./services/QdrantVectorService"));
const PORT = Number(process.env.PORT || 4000);
/**
 * Start server
 */
async function startServer() {
    try {
        // Test database connection
        await prisma_1.default.$connect();
        console.log("✅ Database connected successfully");
        // Initialize Qdrant Vector Database collection
        try {
            await QdrantVectorService_1.default.initializeCollection();
            console.log("✅ Qdrant Vector DB initialized successfully");
        }
        catch (error) {
            console.error("⚠️ Qdrant initialization failed:", error);
            console.log("⚠️ Real-time product sync will not work until Qdrant is configured");
        }
        // Create Express app
        const app = (0, app_1.default)();
        // Start listening
        app.listen(PORT, () => {
            console.log(`🚀 Backend server running on http://localhost:${PORT}`);
            console.log(`📊 Environment: ${process.env.NODE_ENV || "development"}`);
            console.log(`⏰ Started at: ${new Date().toISOString()}`);
        });
    }
    catch (error) {
        console.error("❌ Failed to start server:", error);
        process.exit(1);
    }
}
/**
 * Graceful shutdown
 */
process.on("SIGTERM", async () => {
    console.log("⚠️ SIGTERM received, shutting down gracefully...");
    await prisma_1.default.$disconnect();
    process.exit(0);
});
process.on("SIGINT", async () => {
    console.log("⚠️ SIGINT received, shutting down gracefully...");
    await prisma_1.default.$disconnect();
    process.exit(0);
});
// Start the server
startServer();
