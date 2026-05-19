// src/app.ts - Express Application Setup
import express, { Application } from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import path from "path";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler";

// Import routes
import chatRoutes from "./routes/chat.routes";
import authRoutes from "./routes/auth";
import storeRoutes from "./routes/storeRoutes";
import productRoutes from "./routes/products";
import orderRoutes from "./routes/orders";
import cartRoutes from "./routes/cart.routes";
import customerRoutes from "./routes/customers";
import statsRoutes from "./routes/stats";
import policyRoutes from "./routes/policyRoutes";
import categoryRoutes from "./routes/categoryRoutes";
import uploadRoutes from "./routes/uploadRoutes";
import addressRoutes from "./routes/addressRoutes";
import profileRoutes from "./routes/profileRoutes";
import recommendationRoutes from "./routes/recommendationRoutes";

/**
 * Create and configure Express application
 */
export function createApp(): Application {
  const app = express();

  // ===== MIDDLEWARE =====
  app.use(cors());
  app.use(express.json({ limit: "50mb" })); // Increase limit for large product data with images
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Serve static files (uploads)
  app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

  // ===== RATE LIMIT (ANTI-DOS) =====
  const limiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 1000, // limit each IP to 100 requests per windowMs
    message: {
      error: "Too many requests from this IP, please try again after 1 minute",
    },
  });

  // Apply rate limit to all API routes
  app.use("/api", limiter);

  // ===== ROUTES =====

  // Health check
  app.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // Auth routes
  app.use("/api/auth", authRoutes);

  // Recommendation engine routes (public, used by chatbot backend)
  app.use("/api/auth", recommendationRoutes);

  // Store routes
  app.use("/api/store", storeRoutes);

  // Shop Policy routes
  app.use("/api/stores", policyRoutes);

  // Category routes
  app.use("/api/stores", categoryRoutes);

  // Upload routes
  app.use("/api/upload", uploadRoutes);

  // Product routes
  app.use("/api/products", productRoutes);

  // Order routes
  app.use("/api/orders", orderRoutes);

  // Cart routes
  app.use("/api/cart", cartRoutes);

  // Customer routes (Admin)
  app.use("/api/customers", customerRoutes);

  // Customer Profile routes
  app.use("/api/customer/profile", profileRoutes);

  // Address routes (Customer addresses)
  app.use("/api/customer/addresses", addressRoutes);

  // Stats routes (Analytics Dashboard)
  app.use("/api/stats", statsRoutes);
  app.use("/api/chat", chatRoutes);

  // ===== ERROR HANDLERS (MUST BE LAST) =====
  app.use(notFoundHandler); // 404 handler
  app.use(errorHandler); // Global error handler

  return app;
}

export default createApp;
