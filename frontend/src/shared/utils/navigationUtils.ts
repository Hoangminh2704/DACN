/**
 * Navigation Helper for Product Detail Pages
 * Centralized function to navigate to product detail with SEO-friendly slug
 */

import type { NavigateFunction } from "react-router-dom";
import { createUniqueSlug } from "./slugUtils";

/**
 * Navigate to product detail page with SEO-friendly URL
 * @param navigate - React Router navigate function
 * @param productId - Product ID
 * @param productName - Product name for slug generation
 */
export const navigateToProduct = (
  navigate: NavigateFunction,
  productId: number,
  productName: string,
): void => {
  // Extract shop slug from current URL
  const currentPath = window.location.pathname;
  const pathParts = currentPath.split("/");
  const shopIndex = pathParts.indexOf("shop");
  const shopSlug =
    shopIndex >= 0 && pathParts[shopIndex + 1]
      ? pathParts[shopIndex + 1]
      : localStorage.getItem("last_visited_shop_slug") || "";

  // Create SEO-friendly slug
  const productSlug = createUniqueSlug(productName, productId);

  // Navigate
  if (shopSlug) {
    navigate(`/shop/${shopSlug}/product/${productSlug}`);
  } else {
    // Fallback
    navigate(`/product/${productSlug}`);
  }
};

/**
 * Get product detail URL (for href links)
 * @param productId - Product ID
 * @param productName - Product name for slug generation
 * @returns Full product detail URL
 */
export const getProductUrl = (
  productId: number,
  productName: string,
): string => {
  // Extract shop slug from current URL
  const currentPath = window.location.pathname;
  const pathParts = currentPath.split("/");
  const shopIndex = pathParts.indexOf("shop");
  const shopSlug =
    shopIndex >= 0 && pathParts[shopIndex + 1]
      ? pathParts[shopIndex + 1]
      : localStorage.getItem("last_visited_shop_slug") || "";

  // Create SEO-friendly slug
  const productSlug = createUniqueSlug(productName, productId);

  // Return URL
  if (shopSlug) {
    return `/shop/${shopSlug}/product/${productSlug}`;
  } else {
    return `/product/${productSlug}`;
  }
};
