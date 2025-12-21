import { Request, Response } from "express";
import CustomerService from "../services/CustomerService";
import { catchAsync } from "../utils/catchAsync";

class CustomerController {
    /**
     * GET /api/customers
     * Get all customers with pagination and search
     */
    getCustomers = catchAsync(async (req: Request, res: Response) => {
        const {
            page = "1",
            limit = "10",
            search = "",
            status,
            storeId,
        } = req.query as {
            page?: string;
            limit?: string;
            search?: string;
            status?: "ACTIVE" | "BLOCKED";
            storeId?: string;
        };

        // Validate storeId is provided
        if (!storeId) {
            return res.status(400).json({
                success: false,
                error: "storeId is required",
            });
        }

        console.log(`📥 [CustomerController] GET /api/customers`, {
            page,
            limit,
            search,
            status,
            storeId,
        });

        const result = await CustomerService.getCustomers({
            page: parseInt(page),
            limit: parseInt(limit),
            search: search || undefined,
            status,
            storeId, // Pass storeId to service
        });

        res.json({
            success: true,
            ...result,
        });
    });

    /**
     * GET /api/customers/:id
     * Get customer detail by ID
     */
    getCustomerById = catchAsync(async (req: Request, res: Response) => {
        const { id } = req.params;

        console.log(`📥 [CustomerController] GET /api/customers/${id}`);

        const customer = await CustomerService.getCustomerById(id);

        res.json({
            success: true,
            customer,
        });
    });

    /**
     * PATCH /api/customers/:id/status
     * Update customer status (Block/Unblock)
     */
    updateCustomerStatus = catchAsync(async (req: Request, res: Response) => {
        const { id } = req.params;
        const { status } = req.body as { status: "ACTIVE" | "BLOCKED" };

        console.log(
            `📥 [CustomerController] PATCH /api/customers/${id}/status`,
            status
        );

        if (!status || !["ACTIVE", "BLOCKED"].includes(status)) {
            return res.status(400).json({
                success: false,
                error: "Invalid status. Must be ACTIVE or BLOCKED",
            });
        }

        const result = await CustomerService.updateCustomerStatus(id, status);

        res.json(result);
    });
}

export default new CustomerController();
