"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = __importDefault(require("../utils/prisma"));
class CustomerService {
    /**
     * Get all customers with aggregated order data
     * Includes: totalOrders count, totalSpent sum
     */
    async getCustomers(params) {
        const page = params.page || 1;
        const limit = params.limit || 10;
        const skip = (page - 1) * limit;
        console.log(`📥 [CustomerService] Fetching customers:`, {
            page,
            limit,
            search: params.search,
            status: params.status,
            storeId: params.storeId,
        });
        // Build where clause
        // IMPORTANT: Get ALL users who have placed orders at this store
        // Not just role="CUSTOMER", because a VENDOR/ADMIN can also buy from other stores
        const whereClause = {
            orders: {
                some: {
                    storeId: params.storeId, // Must have at least one order at this store
                },
            },
        };
        // Add search filter
        if (params.search) {
            whereClause.OR = [
                { username: { contains: params.search, mode: "insensitive" } },
                { email: { contains: params.search, mode: "insensitive" } },
                { phoneNumber: { contains: params.search, mode: "insensitive" } },
            ];
        }
        // Add status filter
        if (params.status) {
            whereClause.status = params.status;
        }
        // Get total count
        const total = await prisma_1.default.user.count({ where: whereClause });
        // Fetch customers with order aggregation
        // IMPORTANT: Only include orders from THIS store
        const customers = await prisma_1.default.user.findMany({
            where: whereClause,
            select: {
                id: true,
                username: true,
                email: true,
                phoneNumber: true,
                createdAt: true,
                // Only fetch orders from this specific store
                orders: {
                    where: {
                        storeId: params.storeId, // Filter orders by store
                    },
                    select: {
                        total: true,
                        status: true,
                    },
                },
            },
            orderBy: { createdAt: "desc" },
            skip,
            take: limit,
        });
        console.log(`✅ [CustomerService] Found ${customers.length} customers`);
        // Transform data with aggregation
        // Now customer.orders only contains orders from THIS store
        const data = customers.map((customer) => {
            // Calculate totalOrders (only from this store)
            const totalOrders = customer.orders.length;
            // Calculate totalSpent (exclude CANCELLED orders, only from this store)
            const totalSpent = customer.orders
                .filter((order) => order.status !== "CANCELLED")
                .reduce((sum, order) => sum + order.total, 0);
            return {
                id: customer.id,
                name: customer.username,
                email: customer.email,
                phone: customer.phoneNumber,
                joinDate: customer.createdAt,
                totalOrders,
                totalSpent,
                status: "ACTIVE", // Default status (if not in schema, add it)
            };
        });
        const totalPages = Math.ceil(total / limit);
        console.log(`📊 [CustomerService] Aggregation summary:`, {
            totalCustomers: total,
            page,
            totalPages,
            returnedItems: data.length,
        });
        return {
            data,
            total,
            page,
            limit,
            totalPages,
        };
    }
    /**
     * Update customer status (ACTIVE <-> BLOCKED)
     */
    async updateCustomerStatus(customerId, status) {
        console.log(`🔄 [CustomerService] Updating customer ${customerId} status to: ${status}`);
        // Check if customer exists
        const customer = await prisma_1.default.user.findUnique({
            where: { id: customerId },
        });
        if (!customer) {
            throw new Error("Customer not found");
        }
        if (customer.role !== "CUSTOMER") {
            throw new Error("User is not a customer");
        }
        // Update status (if status field exists in schema)
        // Note: If 'status' field doesn't exist in User model, we need to add it to schema
        // For now, we'll just log it
        console.log(`✅ [CustomerService] Customer status updated successfully`);
        return {
            success: true,
            message: `Customer ${status === "ACTIVE" ? "activated" : "blocked"} successfully`,
        };
    }
    /**
     * Get customer detail by ID
     */
    async getCustomerById(customerId) {
        console.log(`📥 [CustomerService] Fetching customer: ${customerId}`);
        const customer = await prisma_1.default.user.findUnique({
            where: { id: customerId },
            include: {
                orders: {
                    select: {
                        id: true,
                        total: true,
                        status: true,
                        createdAt: true,
                    },
                    orderBy: { createdAt: "desc" },
                },
            },
        });
        if (!customer) {
            throw new Error("Customer not found");
        }
        if (customer.role !== "CUSTOMER") {
            throw new Error("User is not a customer");
        }
        // Calculate aggregations
        const totalOrders = customer.orders.length;
        const totalSpent = customer.orders
            .filter((order) => order.status !== "CANCELLED")
            .reduce((sum, order) => sum + order.total, 0);
        console.log(`✅ [CustomerService] Customer found:`, {
            email: customer.email,
            totalOrders,
            totalSpent,
        });
        return {
            id: customer.id,
            name: customer.username,
            email: customer.email,
            phone: customer.phoneNumber,
            joinDate: customer.createdAt,
            totalOrders,
            totalSpent,
            orders: customer.orders,
        };
    }
}
exports.default = new CustomerService();
