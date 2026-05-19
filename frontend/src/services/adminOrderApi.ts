import axios from "axios";
import type { Order, OrderStatus } from "../types/order";

const API_BASE_URL = "http://localhost:4000/api";

/**
 * Get authentication token from localStorage
 */
const getAuthToken = (): string | null => {
  return localStorage.getItem("auth_token");
};

// ==========================================
// ADMIN ORDER MANAGEMENT API
// ==========================================

export interface GetOrdersParams {
  storeId: string;
  status?: OrderStatus;
  page?: number;
  limit?: number;
}

export interface GetOrdersResponse {
  success: boolean;
  count: number;
  orders: Order[];
  error?: string;
}

export interface UpdateOrderStatusRequest {
  status: OrderStatus;
}

export interface UpdateOrderStatusResponse {
  success: boolean;
  order: Order;
  message: string;
  error?: string;
}

/**
 * Get all orders for admin (by storeId)
 * GET /api/orders?storeId=xxx&status=PENDING
 */
export const getAllOrders = async (
  params: GetOrdersParams
): Promise<GetOrdersResponse> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("No authentication token found. Please login first.");
  }

  const queryParams = new URLSearchParams({
    storeId: params.storeId,
    ...(params.status && { status: params.status }),
    ...(params.page && { page: params.page.toString() }),
    ...(params.limit && { limit: params.limit.toString() }),
  });

  const response = await axios.get<GetOrdersResponse>(
    `${API_BASE_URL}/orders?${queryParams.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};

/**
 * Get order detail by ID (admin view)
 * GET /api/orders/:id
 */
export const getOrderById = async (orderId: string): Promise<Order> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("No authentication token found. Please login first.");
  }

  const response = await axios.get<Order>(`${API_BASE_URL}/orders/${orderId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};

/**
 * Update order status (admin action)
 * PATCH /api/orders/:id/status
 */
export const updateOrderStatus = async (
  orderId: string,
  status: OrderStatus
): Promise<UpdateOrderStatusResponse> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("No authentication token found. Please login first.");
  }

  const response = await axios.patch<UpdateOrderStatusResponse>(
    `${API_BASE_URL}/orders/${orderId}/status`,
    { status },
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};

/**
 * Get pending orders count (for sidebar badge)
 * GET /api/orders/pending-count?storeId=xxx
 */
export interface PendingCountResponse {
  success: boolean;
  count: number;
}

export const getPendingOrdersCount = async (
  storeId: string,
): Promise<number> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("No authentication token found. Please login first.");
  }

  const response = await axios.get<PendingCountResponse>(
    `${API_BASE_URL}/orders/pending-count?storeId=${encodeURIComponent(storeId)}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  return response.data.count;
};

/**
 * Get order statistics (for dashboard)
 */
export interface OrderStats {
  total: number;
  pending: number;
  confirmed: number;
  shipping: number;
  completed: number;
  cancelled: number;
}

export const getOrderStats = async (storeId: string): Promise<OrderStats> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("No authentication token found. Please login first.");
  }

  // Fetch all orders and calculate stats
  const response = await getAllOrders({ storeId });

  const stats: OrderStats = {
    total: response.orders.length,
    pending: response.orders.filter((o) => o.status === "PENDING").length,
    confirmed: response.orders.filter((o) => o.status === "CONFIRMED").length,
    shipping: response.orders.filter((o) => o.status === "SHIPPING").length,
    completed: response.orders.filter((o) => o.status === "COMPLETED").length,
    cancelled: response.orders.filter((o) => o.status === "CANCELLED").length,
  };

  return stats;
};
