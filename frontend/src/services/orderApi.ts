import axios from "axios";
import type {
  MyOrdersResponse,
  OrderDetailResponse,
  CancelOrderResponse,
} from "../types/order";

const API_BASE_URL = "http://localhost:4000/api";

/**
 * Get authentication token from localStorage
 */
const getAuthToken = (): string | null => {
  return localStorage.getItem("auth_token");
};

/**
 * Get all orders for logged-in customer
 */
export const getMyOrders = async (): Promise<MyOrdersResponse> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("No authentication token found. Please login first.");
  }

  const response = await axios.get<MyOrdersResponse>(
    `${API_BASE_URL}/orders/my-orders`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};

/**
 * Get order detail by ID
 */
export const getOrderDetail = async (
  orderId: string
): Promise<OrderDetailResponse> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("No authentication token found. Please login first.");
  }

  const response = await axios.get<OrderDetailResponse>(
    `${API_BASE_URL}/orders/my-orders/${orderId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};

/**
 * Cancel order (only if status is PENDING)
 */
export const cancelOrder = async (
  orderId: string
): Promise<CancelOrderResponse> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("No authentication token found. Please login first.");
  }

  const response = await axios.put<CancelOrderResponse>(
    `${API_BASE_URL}/orders/my-orders/${orderId}/cancel`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};
