// src/services/productApi.ts (Updated for JSONB support)
import axios from "axios";
import type { ProductType, ProductVariant } from "../types/product.updated";

const API_BASE_URL = "http://localhost:4000/api";

const getAuthToken = (): string | null => {
  return localStorage.getItem("auth_token");
};

interface CreateProductPayload {
  storeId: string;
  sku?: string;
  productName: string;
  category?: string;
  price: number;
  oldPrice?: number;
  quantity: number;
  imageUrl?: string;
  imageUrls?: string[];
  description?: string;

  // JSONB fields
  attributes?: Record<string, string | number | boolean>;
  variants?: ProductVariant[];
}

/**
 * Create new product with JSONB support
 */
export const createProduct = async (
  data: CreateProductPayload
): Promise<ProductType> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("Not authenticated");
  }

  // If variants exist, calculate total quantity
  const totalQuantity = data.variants
    ? data.variants.reduce((sum, v) => sum + v.stock, 0)
    : data.quantity;

  const payload = {
    ...data,
    quantity: totalQuantity,
  };

  console.log("📤 Creating product with JSONB:", payload);

  const response = await axios.post(`${API_BASE_URL}/products`, payload, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  return response.data;
};

/**
 * Update product with JSONB support
 */
export const updateProduct = async (
  id: number,
  data: Partial<CreateProductPayload>
): Promise<ProductType> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("Not authenticated");
  }

  // If variants exist in update, recalculate quantity
  if (data.variants) {
    data.quantity = data.variants.reduce((sum, v) => sum + v.stock, 0);
  }

  const response = await axios.put(`${API_BASE_URL}/products/${id}`, data, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  return response.data;
};

/**
 * Get product by ID (includes JSONB fields)
 */
export const getProductById = async (id: number): Promise<ProductType> => {
  const response = await axios.get(`${API_BASE_URL}/products/${id}`);
  return response.data;
};

/**
 * Get products with filtering
 */
export const getProducts = async (params?: {
  storeId?: string;
  category?: string;
  search?: string;
}): Promise<ProductType[]> => {
  const response = await axios.get(`${API_BASE_URL}/products`, { params });
  return response.data;
};

/**
 * Search products by attributes (JSONB query)
 * Example: Find products with OLED screen
 */
export const searchByAttributes = async (
  attributeKey: string,
  attributeValue: string | number | boolean
): Promise<ProductType[]> => {
  const response = await axios.get(
    `${API_BASE_URL}/products/search/attributes`,
    {
      params: {
        key: attributeKey,
        value: attributeValue,
      },
    }
  );
  return response.data;
};

/**
 * Find products with specific variant color
 */
export const searchByVariantColor = async (
  color: string
): Promise<ProductType[]> => {
  const response = await axios.get(`${API_BASE_URL}/products/search/variants`, {
    params: {
      color,
    },
  });
  return response.data;
};

export default {
  createProduct,
  updateProduct,
  getProductById,
  getProducts,
  searchByAttributes,
  searchByVariantColor,
};
