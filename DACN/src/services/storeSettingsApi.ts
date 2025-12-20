// src/services/storeSettingsApi.ts
import axios from "axios";

const API_BASE_URL = "http://localhost:4000/api";

/**
 * Get authentication token from localStorage
 */
const getAuthToken = (): string | null => {
  return localStorage.getItem("auth_token");
};

export interface StoreSettings {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  bannerUrl: string | null;
  themeColor: string;
  description: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  socialLinks: {
    facebook?: string;
    instagram?: string;
    twitter?: string;
    [key: string]: string | undefined;
  } | null;
}

export interface UpdateStoreSettingsData {
  name?: string;
  description?: string;
  themeColor?: string;
  phone?: string;
  email?: string;
  address?: string;
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    twitter?: string;
  };
  logo?: File;
  banner?: File;
}

/**
 * Get store settings by store ID
 */
export const getStoreSettings = async (
  storeId: string
): Promise<StoreSettings> => {
  const token = getAuthToken();
  const response = await axios.get(
    `${API_BASE_URL}/store/settings/${storeId}`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }
  );
  return response.data.data;
};

/**
 * Update store settings with optional file uploads
 */
export const updateStoreSettings = async (
  storeId: string,
  data: UpdateStoreSettingsData
): Promise<StoreSettings> => {
  const token = getAuthToken();
  const formData = new FormData();

  // Add text fields
  if (data.name !== undefined) formData.append("name", data.name);
  if (data.description !== undefined)
    formData.append("description", data.description);
  if (data.themeColor !== undefined)
    formData.append("themeColor", data.themeColor);
  if (data.phone !== undefined) formData.append("phone", data.phone);
  if (data.email !== undefined) formData.append("email", data.email);
  if (data.address !== undefined) formData.append("address", data.address);

  // Add social links as JSON string
  if (data.socialLinks !== undefined) {
    formData.append("socialLinks", JSON.stringify(data.socialLinks));
  }

  // Add files
  if (data.logo) {
    formData.append("logo", data.logo);
  }
  if (data.banner) {
    formData.append("banner", data.banner);
  }

  const response = await axios.patch(
    `${API_BASE_URL}/store/settings/${storeId}`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    }
  );

  return response.data.data;
};
