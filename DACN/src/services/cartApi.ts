// src/services/cartApi.ts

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
  return localStorage.getItem("current_store_id");
};

// ==========================================
// TYPES
// ==========================================

export interface CartItem {
  id: string;
  productId: number;
  quantity: number;
  selectedColor: string | null;
  selectedSize: string | null;
  product: {
    id: number;
    productName: string | null;
    price: number;
    imageUrl: string | null;
    quantity: number;
    storeId: string;
    color: string[];
    size: string[];
  };
}

export interface Cart {
  id: string;
  userId: string;
  items: CartItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CartResponse {
  success: boolean;
  data: {
    cart: Cart | null;
    itemCount: number;
    total: number;
  };
}

export interface AddToCartData {
  productId: number;
  quantity: number;
  selectedColor?: string | null;
  selectedSize?: string | null;
}

export interface SyncCartItem {
  productId: number;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
}

export interface SyncCartResponse {
  success: boolean;
  data: {
    message: string;
    results: {
      added: CartItem[];
      updated: CartItem[];
      failed: Array<{ productId: number; reason: string }>;
    };
    summary: {
      added: number;
      updated: number;
      failed: number;
    };
  };
}

export interface ApiResponse {
  success: boolean;
  data: unknown;
}

// ==========================================
// CART API
// ==========================================

/**
 * Get cart items for current store
 */
export const getCart = async (storeId?: string): Promise<CartResponse> => {
  const token = getAuthToken();
  const currentStoreId = storeId || getCurrentStoreId();

  if (!token) {
    throw new Error("Not authenticated. Please login first.");
  }

  if (!currentStoreId) {
    throw new Error("Store ID not found");
  }

  console.log("🔐 Get Cart - Auth Token:", token.substring(0, 20) + "...");
  console.log(
    "📤 Get Cart - Request URL:",
    `${API_BASE_URL}/cart?storeId=${currentStoreId}`
  );
  console.log("🏪 Get Cart - Store ID:", currentStoreId);

  const response = await fetch(
    `${API_BASE_URL}/cart?storeId=${currentStoreId}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );

  console.log("📥 Get Cart - Response Status:", response.status);
  console.log("📥 Get Cart - Response OK:", response.ok);

  if (!response.ok) {
    const error = await response.json();
    console.error("❌ Get Cart - API Error:", error);
    throw new Error(error.error || "Failed to fetch cart");
  }

  const result = await response.json();
  console.log("✅ Get Cart - API Response:", result);
  return result;
};

/**
 * Add item to cart
 */
export const addToCart = async (data: AddToCartData): Promise<ApiResponse> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("Not authenticated. Please login first.");
  }

  console.log("🔐 Auth Token:", token.substring(0, 20) + "...");
  console.log("📤 Request URL:", `${API_BASE_URL}/cart`);
  console.log("📤 Request Data:", data);

  const response = await fetch(`${API_BASE_URL}/cart`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  console.log("📥 Response Status:", response.status);
  console.log("📥 Response OK:", response.ok);

  if (!response.ok) {
    const error = await response.json();
    console.error("❌ API Error Response:", error);
    throw new Error(error.error || "Failed to add item to cart");
  }

  const result = await response.json();
  console.log("✅ API Success Response:", result);
  return result;
};

/**
 * Update cart item quantity
 */
export const updateItemQuantity = async (
  itemId: string,
  quantity: number
): Promise<ApiResponse> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("Not authenticated. Please login first.");
  }

  const response = await fetch(`${API_BASE_URL}/cart/${itemId}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ quantity }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to update item quantity");
  }

  return response.json();
};

/**
 * Remove item from cart
 */
export const removeItem = async (itemId: string): Promise<ApiResponse> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("Not authenticated. Please login first.");
  }

  const response = await fetch(`${API_BASE_URL}/cart/${itemId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to remove item");
  }

  return response.json();
};

/**
 * Sync localStorage cart to database
 * Called when user logs in
 */
export const syncCart = async (
  items: SyncCartItem[]
): Promise<SyncCartResponse> => {
  const token = getAuthToken();

  if (!token) {
    throw new Error("Not authenticated. Please login first.");
  }

  const response = await fetch(`${API_BASE_URL}/cart/sync`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ items }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to sync cart");
  }

  return response.json();
};

/**
 * Get cart item count for badge
 */
export const getCartCount = async (storeId?: string): Promise<number> => {
  const token = getAuthToken();
  const currentStoreId = storeId || getCurrentStoreId();

  if (!token || !currentStoreId) {
    return 0;
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/cart/count?storeId=${currentStoreId}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      return 0;
    }

    const data = await response.json();
    return data.data.count || 0;
  } catch (error) {
    console.error("Failed to get cart count:", error);
    return 0;
  }
};

/**
 * Clear cart after checkout
 */
export const clearCartByStore = async (
  storeId?: string
): Promise<ApiResponse> => {
  const token = getAuthToken();
  const currentStoreId = storeId || getCurrentStoreId();

  if (!token || !currentStoreId) {
    throw new Error("Not authenticated or store ID not found");
  }

  const response = await fetch(`${API_BASE_URL}/cart/clear/${currentStoreId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to clear cart");
  }

  return response.json();
};

// ==========================================
// HELPER FUNCTIONS
// ==========================================

/**
 * Check if user is logged in
 */
export const isLoggedIn = (): boolean => {
  return !!getAuthToken();
};

/**
 * Get localStorage cart (for migration)
 */
export const getLocalStorageCart = (): SyncCartItem[] => {
  try {
    const cart = localStorage.getItem("cart");
    if (!cart) return [];

    const parsedCart = JSON.parse(cart);

    // Transform cart format if needed
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return parsedCart.map((item: any) => ({
      productId: item.id || item.productId,
      quantity: item.quantity || 1,
      selectedColor: item.selectedColor || item.color,
      selectedSize: item.selectedSize || item.size,
    }));
  } catch (error) {
    console.error("Failed to parse localStorage cart:", error);
    return [];
  }
};

/**
 * Clear localStorage cart
 */
export const clearLocalStorageCart = (): void => {
  localStorage.removeItem("cart");
};

/**
 * Sync localStorage cart to database on login
 */
export const syncLocalStorageCart = async (): Promise<void> => {
  const localCart = getLocalStorageCart();

  if (localCart.length === 0) {
    console.log("No items in localStorage cart to sync");
    return;
  }

  try {
    console.log(
      `Syncing ${localCart.length} items from localStorage to database...`
    );
    const result = await syncCart(localCart);

    console.log("✅ Cart sync completed:", result.data.summary);

    // Clear localStorage after successful sync
    clearLocalStorageCart();

    // Show notification to user
    if (result.data.summary.failed > 0) {
      console.warn(
        `⚠️ ${result.data.summary.failed} items could not be synced`,
        result.data.results.failed
      );
    }
  } catch (error) {
    console.error("Failed to sync cart:", error);
    throw error;
  }
};
