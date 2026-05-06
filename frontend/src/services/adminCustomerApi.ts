import axios from "axios";

const API_BASE_URL = "http://localhost:4000/api";

/**
 * Get authentication token from localStorage
 */
const getAuthToken = (): string | null => {
  return localStorage.getItem("auth_token");
};

/**
 * Get current store ID from localStorage
 * Using same key as Orders API for consistency
 */
const getCurrentStoreId = (): string | null => {
  return localStorage.getItem("storeId");
};

// ==========================================
// TYPES
// ==========================================

export interface Customer {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  joinDate: string | Date;
  totalOrders: number;
  totalSpent: number;
  status: "ACTIVE" | "BLOCKED";
}

export interface GetCustomersParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: "ACTIVE" | "BLOCKED";
  storeId?: string; // Optional, will use current store if not provided
}

export interface GetCustomersResponse {
  success: boolean;
  data: Customer[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface UpdateCustomerStatusResponse {
  success: boolean;
  message: string;
}

// ==========================================
// API FUNCTIONS
// ==========================================

/**
 * Get all customers with pagination and search
 * GET /api/customers?page=1&limit=10&search=john
 */
export const getCustomers = async (
  params: GetCustomersParams = {}
): Promise<GetCustomersResponse> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("No authentication token found. Please login first.");
  }

  // Get storeId from params or localStorage
  const storeId = params.storeId || getCurrentStoreId();

  if (!storeId) {
    throw new Error("No store ID found. Please select a store first.");
  }

  const queryParams = new URLSearchParams();
  queryParams.append("storeId", storeId); // REQUIRED
  if (params.page) queryParams.append("page", params.page.toString());
  if (params.limit) queryParams.append("limit", params.limit.toString());
  if (params.search) queryParams.append("search", params.search);
  if (params.status) queryParams.append("status", params.status);

  const response = await axios.get<GetCustomersResponse>(
    `${API_BASE_URL}/customers?${queryParams.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};

/**
 * Get customer detail by ID
 * GET /api/customers/:id
 */
export const getCustomerById = async (
  customerId: string
): Promise<Customer> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("No authentication token found. Please login first.");
  }

  const response = await axios.get<{ success: boolean; data: Customer }>(
    `${API_BASE_URL}/customers/${customerId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data.data;
};

/**
 * Update customer status (Block/Unblock)
 * PATCH /api/customers/:id/status
 */
export const updateCustomerStatus = async (
  customerId: string,
  status: "ACTIVE" | "BLOCKED"
): Promise<UpdateCustomerStatusResponse> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("No authentication token found. Please login first.");
  }

  const response = await axios.patch<UpdateCustomerStatusResponse>(
    `${API_BASE_URL}/customers/${customerId}/status`,
    { status },
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};
