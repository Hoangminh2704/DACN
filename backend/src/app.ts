import express, { Application } from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import path from "path";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler";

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

export function createApp(): Application {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: "50mb" })); // Allow large product payloads with images
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

  const limiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 1000,
    message: {
      error: "Too many requests from this IP, please try again after 1 minute",
    },
  });

  app.use("/api", limiter);

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.use("/api/auth", authRoutes);

  app.use("/api/auth", recommendationRoutes);

  app.use("/api/store", storeRoutes);

  app.use("/api/stores", policyRoutes);

  app.use("/api/stores", categoryRoutes);

  app.use("/api/upload", uploadRoutes);

  app.use("/api/products", productRoutes);

  app.use("/api/orders", orderRoutes);

  app.use("/api/cart", cartRoutes);

  app.use("/api/customers", customerRoutes);

  app.use("/api/customer/profile", profileRoutes);

  app.use("/api/customer/addresses", addressRoutes);

  app.use("/api/stats", statsRoutes);
  app.use("/api/chat", chatRoutes);

  // Error handlers must be last
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
