// src/routes/stats.ts
import { Router } from "express";
import StatsController from "../controllers/StatsController";

const router = Router();

// GET /api/stats/dashboard - Get dashboard analytics
router.get("/dashboard", StatsController.getDashboardStats);

export default router;
