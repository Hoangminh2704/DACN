"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/stats.ts
const express_1 = require("express");
const StatsController_1 = __importDefault(require("../controllers/StatsController"));
const router = (0, express_1.Router)();
// GET /api/stats/dashboard - Get dashboard analytics
router.get("/dashboard", StatsController_1.default.getDashboardStats);
exports.default = router;
