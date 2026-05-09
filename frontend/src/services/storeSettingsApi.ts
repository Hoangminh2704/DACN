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
  introCoverFeatures?: Array<{
    icon: string;
    text: string;
  }>;
  introShopImage?: string | null;
  introShopTitle?: string | null;
  introShopDescription?: string | null;
  introFieldDescription?: string | null;
  introFieldItems?: Array<{
    icon: string;
    text: string;
  }>;
  introProcessDescription?: string | null;
  introSlidesDescription?: string | null;
  introSlides?: Array<{
    image: string;
    title: string;
    subtitle: string;
  }>;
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
  discountBanner?: string; // URL for discount banner background
  marketplaceCardBanner?: string | null; // URL for marketplace card banner used in marketplace cards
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
  storeId: string,
): Promise<StoreSettings> => {
  const token = getAuthToken();
  const response = await axios.get(
    `${API_BASE_URL}/store/settings/${storeId}`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    },
  );
  return response.data.data;
};

/**
 * Update store settings with optional file uploads
 */
export const updateStoreSettings = async (
  storeId: string,
  data: UpdateStoreSettingsData,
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
    },
  );

  return response.data.data;
};

/**
 * Update store appearance with hero banners, favicon, etc.
 */
export interface UpdateAppearanceData {
  logo?: File;
  favicon?: File;
  heroBanners?: File[]; // Multiple NEW files for slider
  slidesMetadata?: Array<{
    index: number;
    type: "new" | "existing";
    url: string | null;
  }>; // Metadata for mixed state
  featuredBanner1?: File;
  featuredBanner2?: File;
  introCover?: File;
  introHeadline?: string;
  introContent?: string;
  themeColor?: string;

  // New banner types
  categoryBanners?: File[]; // Multiple NEW category banner files
  categoryBannersMetadata?: Array<{
    index: number;
    type: "new" | "existing";
    imageUrl: string | null;
    header: string;
    content: string;
  }>; // Metadata for mixed state (includes text data)
  verticalBanner?: File; // Single vertical banner for Product
  verticalBannerData?: {
    productName: string;
    discount: string;
    ctaText: string;
  }; // Text data for vertical banner
  discountBanner?: File; // Horizontal discount banner background
  marketplaceCardBanner?: File; // Image used for marketplace card banner
  horizontalBannerData?: Array<{
    icon: string;
    title: string;
    description: string;
  }>; // Horizontal banner items
  introCoverFeatures?: Array<{
    icon: string;
    text: string;
  }>; // Cover features (3 items with icon + text)
  introShopImage?: File; // Shop image for About System section
  introShopTitle?: string;
  introShopDescription?: string;
  introFieldDescription?: string; // Description for Field section
  introFieldItems?: Array<{
    icon: string;
    text: string;
  }>; // Field items (8 items with icon + text)
  introProcessDescription?: string; // Description for Process section
  introSlidesDescription?: string; // Description for Slides section
  introSlides?: Array<{
    image: string;
    title: string;
    subtitle: string;
  }>; // Slide items (3 items with image + title + subtitle)
  introSlideImage1?: File; // Slide image 1 file upload
  introSlideImage2?: File; // Slide image 2 file upload
  introSlideImage3?: File; // Slide image 3 file upload
}

export const updateStoreAppearance = async (
  storeId: string,
  data: UpdateAppearanceData,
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

  // NEW: Send slides metadata (order + type)
  if (data.slidesMetadata !== undefined)
    formData.append("slidesMetadata", JSON.stringify(data.slidesMetadata));

  // NEW: Send category banners metadata (order + type + text data)
  if (data.categoryBannersMetadata !== undefined)
    formData.append(
      "categoryBannersMetadata",
      JSON.stringify(data.categoryBannersMetadata),
    );

  // Add vertical banner text data
  if (data.verticalBannerData)
    formData.append(
      "verticalBannerData",
      JSON.stringify(data.verticalBannerData),
    );
  if (data.horizontalBannerData)
    formData.append(
      "horizontalBannerData",
      JSON.stringify(data.horizontalBannerData),
    );
  if (data.introCoverFeatures)
    formData.append(
      "introCoverFeatures",
      JSON.stringify(data.introCoverFeatures),
    );

  // Add single files
  if (data.logo) formData.append("logo", data.logo);
  if (data.favicon) formData.append("favicon", data.favicon);
  if (data.featuredBanner1)
    formData.append("featuredBanner1", data.featuredBanner1);
  if (data.featuredBanner2)
    formData.append("featuredBanner2", data.featuredBanner2);
  if (data.introCover) formData.append("introCover", data.introCover);
  if (data.introShopImage)
    formData.append("introShopImage", data.introShopImage);
  if (data.introShopTitle !== undefined)
    formData.append("introShopTitle", data.introShopTitle);
  if (data.introShopDescription !== undefined)
    formData.append("introShopDescription", data.introShopDescription);
  if (data.introFieldDescription !== undefined)
    formData.append("introFieldDescription", data.introFieldDescription);
  if (data.introFieldItems !== undefined)
    formData.append("introFieldItems", JSON.stringify(data.introFieldItems));
  if (data.introProcessDescription !== undefined)
    formData.append("introProcessDescription", data.introProcessDescription);
  if (data.introSlidesDescription !== undefined)
    formData.append("introSlidesDescription", data.introSlidesDescription);
  if (data.introSlides !== undefined)
    formData.append("introSlides", JSON.stringify(data.introSlides));

  // Add slide image files
  if (data.introSlideImage1)
    formData.append("introSlideImage1", data.introSlideImage1);
  if (data.introSlideImage2)
    formData.append("introSlideImage2", data.introSlideImage2);
  if (data.introSlideImage3)
    formData.append("introSlideImage3", data.introSlideImage3);

  if (data.verticalBanner)
    formData.append("verticalBanner", data.verticalBanner);
  if (data.discountBanner)
    formData.append("discountBanner", data.discountBanner);

  // Add marketplace card banner file
  if (data.marketplaceCardBanner)
    formData.append("marketplaceCardBanner", data.marketplaceCardBanner);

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
    },
  );

  return response.data.data;
};
