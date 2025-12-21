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
  // Appearance fields
  faviconUrl?: string | null;
  heroBanners?: string[];
  introCoverUrl?: string | null;
  introHeadline?: string | null;
  introContent?: string | null;
  // New banner fields
  categoryBanners?: Array<{
    id: string;
    imageUrl: string;
    header: string;
    content: string;
  }>;
  verticalBanner?: {
    imageUrl: string;
    productName: string;
    discount: string;
    ctaText: string;
  };
  horizontalBanner?: Array<{
    id: string;
    icon: string;
    title: string;
    description: string;
  }>;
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

/**
 * Update store appearance with hero banners, favicon, etc.
 */
export interface UpdateAppearanceData {
  logo?: File;
  favicon?: File;
  heroBanners?: File[]; // Multiple files for slider
  featuredBanner1?: File;
  featuredBanner2?: File;
  introCover?: File;
  introHeadline?: string;
  introContent?: string;
  themeColor?: string;
  appendHeroBanners?: boolean; // If true, append to existing banners; if false, replace

  // New banner types
  categoryBanners?: File[]; // Multiple category banners
  categoryBannersData?: Array<{ header: string; content: string }>; // Text data for category banners
  verticalBanner?: File; // Single vertical banner for Product
  verticalBannerData?: {
    productName: string;
    discount: string;
    ctaText: string;
  }; // Text data for vertical banner
  horizontalBannerData?: Array<{
    icon: string;
    title: string;
    description: string;
  }>; // Horizontal banner items
}

export const updateStoreAppearance = async (
  storeId: string,
  data: UpdateAppearanceData
): Promise<StoreSettings> => {
  const token = getAuthToken();
  const formData = new FormData();

  // Add text fields
  if (data.introHeadline !== undefined)
    formData.append("introHeadline", data.introHeadline);
  if (data.introContent !== undefined)
    formData.append("introContent", data.introContent);
  if (data.themeColor !== undefined)
    formData.append("themeColor", data.themeColor);
  if (data.appendHeroBanners !== undefined)
    formData.append("appendHeroBanners", String(data.appendHeroBanners));

  // Add new banner text data
  if (data.categoryBannersData)
    formData.append(
      "categoryBannersData",
      JSON.stringify(data.categoryBannersData)
    );
  if (data.verticalBannerData)
    formData.append(
      "verticalBannerData",
      JSON.stringify(data.verticalBannerData)
    );
  if (data.horizontalBannerData)
    formData.append(
      "horizontalBannerData",
      JSON.stringify(data.horizontalBannerData)
    );

  // Add single files
  if (data.logo) formData.append("logo", data.logo);
  if (data.favicon) formData.append("favicon", data.favicon);
  if (data.featuredBanner1)
    formData.append("featuredBanner1", data.featuredBanner1);
  if (data.featuredBanner2)
    formData.append("featuredBanner2", data.featuredBanner2);
  if (data.introCover) formData.append("introCover", data.introCover);
  if (data.verticalBanner)
    formData.append("verticalBanner", data.verticalBanner);

  // Add multiple files for hero banners
  if (data.heroBanners && data.heroBanners.length > 0) {
    data.heroBanners.forEach((file) => {
      formData.append("heroBanners", file);
    });
  }

  // Add multiple files for category banners
  if (data.categoryBanners && data.categoryBanners.length > 0) {
    data.categoryBanners.forEach((file) => {
      formData.append("categoryBanners", file);
    });
  }

  const response = await axios.patch(
    `${API_BASE_URL}/store/appearance/${storeId}`,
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
