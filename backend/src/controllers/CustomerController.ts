import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

class CustomerController {
    /**
     * Get all customers for a specific store
     * Customers are users who have placed orders at this store
     */
    async getCustomers(req: Request, res: Response) {
        try {
            const { storeId } = req.params;

            // Get all users who have placed orders at this store with role CUSTOMER
            const customers = await prisma.user.findMany({
                where: {
                    role: "CUSTOMER",
                    // orders: {
                    //     some: {
                    //         storeId: storeId,
                    //     },
                    // },
                },
                select: {
                    id: true,
                    username: true,
                    email: true,
                    phoneNumber: true,
                    address: true,
                    createdAt: true,
                    _count: {
                        select: {
                            orders: {
                                where: {
                                    storeId: storeId,
                                },
                            },
                        },
                    },
                    orders: {
                        where: {
                            storeId: storeId,
                        },
                        select: {
                            id: true,
                            total: true,
                            status: true,
                            createdAt: true,
                        },
                        orderBy: {
                            createdAt: "desc",
                        },
                    },
                },
                orderBy: {
                    createdAt: "desc",
                },
            });

            console.log("✅ Found", customers.length, "customers with role CUSTOMER");

            // Calculate total spent for each customer
            const customersWithStats = customers.map((customer) => {
                const totalSpent = customer.orders.reduce(
                    (sum: number, order: any) => sum + order.total,
                    0
                );
                const lastOrderDate =
                    customer.orders.length > 0 ? customer.orders[0].createdAt : null;

                return {
                    id: customer.id,
                    username: customer.username || "Guest",
                    email: customer.email,
                    phoneNumber: customer.phoneNumber || "N/A",
                    address: customer.address || "N/A",
                    createdAt: customer.createdAt,
                    totalOrders: customer._count.orders,
                    totalSpent: totalSpent,
                    lastOrderDate: lastOrderDate,
                };
            });

            console.log("📊 Returning", customersWithStats.length, "customers with stats");

            res.json(customersWithStats);
        } catch (error) {
            console.error("Error fetching customers:", error);
            res.status(500).json({ error: "Failed to fetch customers" });
        }
    }

    /**
     * Get customer details by ID
     */
    async getCustomerById(req: Request, res: Response) {
        try {
            const { storeId, customerId } = req.params;

            const customer = await prisma.user.findUnique({
                where: {
                    id: customerId,
                    role: "CUSTOMER",
                },
                select: {
                    id: true,
                    username: true,
                    email: true,
                    phoneNumber: true,
                    address: true,
                    createdAt: true,
                    orders: {
                        where: {
                            storeId: storeId,
                        },
                        select: {
                            id: true,
                            total: true,
                            status: true,
                            createdAt: true,
                            items: {
                                select: {
                                    productName: true,
                                    price: true,
                                    quantity: true,
                                    selectedColor: true,
                                    selectedSize: true,
                                },
                            },
                        },
                        orderBy: {
                            createdAt: "desc",
                        },
                    },
                },
            });

            if (!customer) {
                return res.status(404).json({ error: "Customer not found" });
            }

            const totalSpent = customer.orders.reduce(
                (sum: number, order: any) => sum + order.total,
                0
            );

            res.json({
                ...customer,
                totalOrders: customer.orders.length,
                totalSpent: totalSpent,
            });
        } catch (error) {
            console.error("Error fetching customer details:", error);
            res.status(500).json({ error: "Failed to fetch customer details" });
        }
    }
}

export default new CustomerController();
