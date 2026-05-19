// src/services/adminProductApi.ts
import axios from "axios";
import type { ProductType } from "../types/product";

const API_BASE_URL = "http://localhost:4000/api";

const getAuthToken = (): string | null => {
  return localStorage.getItem("auth_token");
};

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${getAuthToken()}` },
});

// ==========================================
// ADMIN PRODUCT MANAGEMENT API
// ==========================================

export interface CreateProductPayload {
  storeId: string;
  productName: string;
  price: number;
  quantity: number;
  category?: string;
  description?: string;
  imageUrl?: string;
  imageUrls?: string[];
  sku?: string;
  oldPrice?: number;
  stockStatus?: "IN_STOCK" | "OUT_OF_STOCK" | "PRE_ORDER";
  brand?: string;
  discount?: number;
  attributes?: Record<string, any>;
  variants?: any[];
  order?: number;
  ratingRate?: number;
  ratingCount?: number;
  link?: string;
}

export interface GetProductsParams {
  storeId: string;
  search?: string;
  type?: string;
  brand?: string;
  page?: number;
  limit?: number;
}

export const getProducts = async (
  params: GetProductsParams,
): Promise<ProductType[]> => {
  const token = getAuthToken();
  if (!token) throw new Error("No auth token. Please login.");

  const query = new URLSearchParams({ storeId: params.storeId });
  if (params.search) query.set("search", params.search);
  if (params.type) query.set("type", params.type);
  if (params.brand) query.set("brand", params.brand);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));

  const res = await axios.get<ProductType[]>(
    `${API_BASE_URL}/products?${query.toString()}`,
    authHeaders(),
  );
  return res.data;
};

export const createProduct = async (
  payload: CreateProductPayload,
): Promise<ProductType> => {
  const token = getAuthToken();
  if (!token) throw new Error("No auth token. Please login.");

  const res = await axios.post<ProductType>(
    `${API_BASE_URL}/products`,
    payload,
    authHeaders(),
  );
  return res.data;
};

export const updateProduct = async (
  productId: number,
  payload: Partial<CreateProductPayload>,
): Promise<ProductType> => {
  const token = getAuthToken();
  if (!token) throw new Error("No auth token. Please login.");

  const res = await axios.put<ProductType>(
    `${API_BASE_URL}/products/${productId}`,
    payload,
    authHeaders(),
  );
  return res.data;
};

export const deleteProduct = async (
  productId: number,
): Promise<void> => {
  const token = getAuthToken();
  if (!token) throw new Error("No auth token. Please login.");

  await axios.delete(`${API_BASE_URL}/products/${productId}`, authHeaders());
};
