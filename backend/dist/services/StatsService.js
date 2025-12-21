"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = __importDefault(require("../utils/prisma"));
class StatsService {
    /**
     * Get dashboard statistics for a specific store
     */
    async getDashboardStats(storeId) {
        console.log(`📊 [StatsService] Calculating stats for store: ${storeId}`);
        // Get date ranges
        const now = new Date();
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        // --- CURRENT PERIOD (Last 30 days) ---
        const currentOrders = await prisma_1.default.order.findMany({
            where: {
                storeId,
                createdAt: { gte: thirtyDaysAgo },
            },
            select: {
                total: true,
                status: true,
            },
        });
        const totalRevenue = currentOrders
            .filter((order) => order.status !== "CANCELLED")
            .reduce((sum, order) => sum + order.total, 0);
        const totalOrders = currentOrders.length;
        // --- PREVIOUS PERIOD (30-60 days ago) for growth calculation ---
        const previousOrders = await prisma_1.default.order.findMany({
            where: {
                storeId,
                createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo },
            },
            select: {
                total: true,
                status: true,
            },
        });
        const previousRevenue = previousOrders
            .filter((order) => order.status !== "CANCELLED")
            .reduce((sum, order) => sum + order.total, 0);
        const previousOrderCount = previousOrders.length;
        // Calculate growth percentages
        const revenueGrowth = previousRevenue > 0
            ? ((totalRevenue - previousRevenue) / previousRevenue) * 100
            : 0;
        const ordersGrowth = previousOrderCount > 0
            ? ((totalOrders - previousOrderCount) / previousOrderCount) * 100
            : 0;
        // --- PRODUCTS COUNT ---
        const totalProducts = await prisma_1.default.product.count({
            where: { storeId },
        });
        // Previous period products (30 days ago)
        const previousProducts = await prisma_1.default.product.count({
            where: {
                storeId,
                createdAt: { lt: thirtyDaysAgo },
            },
        });
        const productsGrowth = previousProducts > 0
            ? ((totalProducts - previousProducts) / previousProducts) * 100
            : 0;
        // --- CUSTOMERS COUNT (unique customers who placed orders) ---
        const currentCustomerIds = await prisma_1.default.order.findMany({
            where: {
                storeId,
                createdAt: { gte: thirtyDaysAgo },
                customerId: { not: null },
            },
            select: { customerId: true },
            distinct: ["customerId"],
        });
        const totalCustomers = currentCustomerIds.length;
        const previousCustomerIds = await prisma_1.default.order.findMany({
            where: {
                storeId,
                createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo },
                customerId: { not: null },
            },
            select: { customerId: true },
            distinct: ["customerId"],
        });
        const previousCustomers = previousCustomerIds.length;
        const customersGrowth = previousCustomers > 0
            ? ((totalCustomers - previousCustomers) / previousCustomers) * 100
            : 0;
        // --- SALES OVER TIME (Last 7 days) ---
        const salesOverTime = [];
        const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        for (let i = 6; i >= 0; i--) {
            const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
            const startOfDay = new Date(date.setHours(0, 0, 0, 0));
            const endOfDay = new Date(date.setHours(23, 59, 59, 999));
            const dayOrders = await prisma_1.default.order.findMany({
                where: {
                    storeId,
                    createdAt: { gte: startOfDay, lte: endOfDay },
                    status: { not: "CANCELLED" },
                },
                select: { total: true },
            });
            const daySales = dayOrders.reduce((sum, order) => sum + order.total, 0);
            salesOverTime.push({
                name: dayNames[startOfDay.getDay()],
                sales: Math.round(daySales),
                orders: dayOrders.length,
            });
        }
        // --- RECENT ORDERS (Last 5) ---
        const recentOrders = await prisma_1.default.order.findMany({
            where: { storeId },
            select: {
                id: true,
                customerName: true,
                total: true,
                status: true,
                createdAt: true,
            },
            orderBy: { createdAt: "desc" },
            take: 5,
        });
        console.log(`✅ [StatsService] Stats calculated successfully`, {
            totalRevenue,
            totalOrders,
            totalCustomers,
            totalProducts,
        });
        return {
            totalRevenue: Math.round(totalRevenue),
            revenueGrowth: Math.round(revenueGrowth * 10) / 10, // Round to 1 decimal
            totalOrders,
            ordersGrowth: Math.round(ordersGrowth * 10) / 10,
            totalProducts,
            productsGrowth: Math.round(productsGrowth * 10) / 10,
            totalCustomers,
            customersGrowth: Math.round(customersGrowth * 10) / 10,
            salesOverTime,
            recentOrders,
        };
    }
}
exports.default = new StatsService();
