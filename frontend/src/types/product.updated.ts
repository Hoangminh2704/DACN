// src/types/product.ts (Updated with JSONB fields)

export interface ProductType {
  id: number;
  storeId: string;

  // Core fields
  sku?: string;
  productName: string;
  category?: string;

  // Pricing
  price: number;
  oldPrice?: number;

  // Inventory
  quantity: number;
  stockStatus: "IN_STOCK" | "OUT_OF_STOCK" | "PRE_ORDER";

  // Media
  imageUrl?: string;
  imageUrls: string[];

  // Description
  description?: string;

  // 🆕 JSONB FIELDS
  attributes?: Record<string, string | number | boolean>;
  variants?: ProductVariant[];

  // Metadata
  order?: number;
  ratingRate?: number;
  ratingCount?: number;
  link?: string;

  // Timestamps
  createdAt: string;
  updatedAt: string;
}

export interface ProductVariant {
  id?: string; // Frontend only (for React key)
  sku: string;
  tier1?: string; // First option (e.g., Color)
  tier2?: string; // Second option (e.g., Size)
  price: number;
  stock: number;
  imageUrl?: string;
}

export interface ProductAttributes {
  [key: string]: string | number | boolean;
}

// Example usage:
// const product: ProductType = {
//   id: 1,
//   storeId: 'store-123',
//   productName: 'iPhone 15 Pro Max',
//   price: 29990000,
//   quantity: 35,
//   stockStatus: 'IN_STOCK',
//   imageUrls: [],
//
//   attributes: {
//     Brand: 'Apple',
//     Screen: '6.7 inch OLED',
//     RAM: '8GB',
//     '5G': true,
//   },
//
//   variants: [
//     {
//       sku: 'IPHONE15-BLUE-128',
//       tier1: 'Blue Titanium',
//       tier2: '128GB',
//       price: 29990000,
//       stock: 15,
//     },
//     {
//       sku: 'IPHONE15-BLACK-256',
//       tier1: 'Black Titanium',
//       tier2: '256GB',
//       price: 34990000,
//       stock: 20,
//     },
//   ],
//
//   createdAt: '2024-12-17T10:00:00Z',
//   updatedAt: '2024-12-17T10:00:00Z',
// };
