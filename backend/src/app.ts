// src/app.ts - Express Application Setup
import express, { Application } from "express";
import cors from "cors";
import path from "path";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler";

// Import routes
import authRoutes from "./routes/auth";
import storeRoutes from "./routes/storeRoutes";
import productRoutes from "./routes/products";
import orderRoutes from "./routes/orders";
import policyRoutes from "./routes/policyRoutes";
import categoryRoutes from "./routes/categoryRoutes";
import customerRoutes from "./routes/customerRoutes";
import uploadRoutes from "./routes/uploadRoutes";

/**
 * Create and configure Express application
 */
export function createApp(): Application {
  const app = express();

  // ===== MIDDLEWARE =====
  app.use(cors());
  app.use(express.json());

  // Serve static files (uploads)
  app.use("/uploads", express.static(path.join(__dirname, "../uploads")));
  console.log(
    "📁 Static files served from:",
    path.join(__dirname, "../uploads")
  );

  // ===== ROUTES =====

  // Health check
  app.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Auth routes
  app.use("/api/auth", authRoutes);

  // Store routes
  app.use("/api/store", storeRoutes);

  // Shop Policy routes
  app.use("/api/stores", policyRoutes);

  // Category routes
  app.use("/api/stores", categoryRoutes);

  // Customer routes
  app.use("/api/stores", customerRoutes);

  // Upload routes
  app.use("/api/upload", uploadRoutes);

  // Product routes
  app.use("/api/products", productRoutes);

  // Order routes
  app.use("/api/orders", orderRoutes);

  // ===== ERROR HANDLERS (MUST BE LAST) =====
  app.use(notFoundHandler); // 404 handler
  app.use(errorHandler); // Global error handler

  return app;
}

export default createApp;
