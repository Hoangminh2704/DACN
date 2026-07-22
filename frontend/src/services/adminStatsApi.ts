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
 */
const getCurrentStoreId = (): string | null => {
  return localStorage.getItem("storeId");
};

// ==========================================
// TYPES
// ==========================================

export interface SalesDataPoint {
  name: string;
  sales: number;
  orders: number;
}

export interface RecentOrder {
  id: string;
  customerName: string;
  total: number;
  status: string;
  createdAt: string;
}

export interface DashboardStats {
  totalRevenue: number;
  revenueGrowth: number;
  totalOrders: number;
  ordersGrowth: number;
  totalProducts: number;
  productsGrowth: number;
  totalCustomers: number;
  customersGrowth: number;
  salesOverTime: SalesDataPoint[];
  recentOrders: RecentOrder[];
}

export interface DashboardResponse {
  success: boolean;
  data: DashboardStats;
}

// ==========================================
// API FUNCTIONS
// ==========================================

/**
 * Get dashboard analytics data
 * GET /api/stats/dashboard?storeId=xxx
 */
export const getDashboardStats = async (
  storeId?: string
): Promise<DashboardStats> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("No authentication token found. Please login first.");
  }

  // Get storeId from params or localStorage
  const currentStoreId = storeId || getCurrentStoreId();

  if (!currentStoreId) {
    throw new Error("No store ID found. Please select a store first.");
  }

  const response = await axios.get<DashboardResponse>(
    `${API_BASE_URL}/stats/dashboard?storeId=${currentStoreId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data.data;
};
