"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const catchAsync_1 = require("../utils/catchAsync");
const StatsService_1 = __importDefault(require("../services/StatsService"));
class StatsController {
    constructor() {
        /**
         * GET /api/stats/dashboard
         * Get dashboard analytics data
         */
        this.getDashboardStats = (0, catchAsync_1.catchAsync)(async (req, res) => {
            const { storeId } = req.query;
            // Validate storeId is provided
            if (!storeId) {
                return res.status(400).json({
                    success: false,
                    error: "storeId is required",
                });
            }
            console.log(`📊 [StatsController] GET /api/stats/dashboard`, { storeId });
            const stats = await StatsService_1.default.getDashboardStats(storeId);
            res.json({
                success: true,
                data: stats,
            });
        });
    }
}
exports.default = new StatsController();
