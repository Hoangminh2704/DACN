import { Request, Response } from "express";
import { catchAsync } from "../utils/catchAsync";
import StatsService from "../services/StatsService";

class StatsController {
  /**
   * GET /api/stats/dashboard
   * Get dashboard analytics data
   */
  getDashboardStats = catchAsync(async (req: Request, res: Response) => {
    const { storeId } = req.query as { storeId?: string };

    // Validate storeId is provided
    if (!storeId) {
      return res.status(400).json({
        success: false,
        error: "storeId is required",
      });
    }

    console.log(`📊 [StatsController] GET /api/stats/dashboard`, { storeId });

    const stats = await StatsService.getDashboardStats(storeId);

    res.json({
      success: true,
      data: stats,
    });
  });
}

export default new StatsController();
