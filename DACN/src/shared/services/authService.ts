// src/shared/services/authService.ts

interface User {
  id: string;
  email: string;
  name: string;
  role: "admin" | "merchant" | "customer";
  storeId?: string;
}

interface LoginResponse {
  success: boolean;
  token?: string;
  user?: User;
  message?: string;
}

export class AuthService {
  private static readonly TOKEN_KEY = "auth_token";
  private static readonly USER_KEY = "user";
  private static readonly ADMIN_SHOP_KEY = "admin_shop_slug";

  // Login
  static async login(email: string, password: string): Promise<LoginResponse> {
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (data.success && data.token && data.user) {
        // Save token and user to localStorage
        localStorage.setItem(this.TOKEN_KEY, data.token);
        localStorage.setItem(this.USER_KEY, JSON.stringify(data.user));

        // If user is admin/merchant and has a store, save shop slug
        if (data.user.role !== "customer" && data.user.storeId) {
          // Fetch store slug from storeId
          const storeResponse = await fetch(
            `/api/store/id/${data.user.storeId}`,
          );
          const storeData = await storeResponse.json();
          if (storeData.slug) {
            localStorage.setItem(this.ADMIN_SHOP_KEY, storeData.slug);
          }
        }

        console.log("✅ Login successful:", data.user.email);
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("auth:login", { detail: { user: data.user } }),
          );
        }
        return data;
      }

      return data;
    } catch (error) {
      console.error("❌ Login error:", error);
      return {
        success: false,
        message: "Login failed. Please try again.",
      };
    }
  }

  // Logout
  static logout(): void {
    console.log("🔄 Logging out...");
    console.log("Before logout - Token:", localStorage.getItem(this.TOKEN_KEY));
    console.log("Before logout - User:", localStorage.getItem(this.USER_KEY));
    console.log(
      "Before logout - Shop:",
      localStorage.getItem(this.ADMIN_SHOP_KEY),
    );

    // Remove new keys
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    localStorage.removeItem(this.ADMIN_SHOP_KEY);

    // Also remove ALL old keys for backward compatibility
    localStorage.removeItem("user_info");
    localStorage.removeItem("user_role");
    localStorage.removeItem("token");
    localStorage.removeItem("shop_slug");

    // Clear all localStorage to be absolutely sure
    console.log("🧹 Clearing all auth-related data from localStorage");

    console.log("After logout - Token:", localStorage.getItem(this.TOKEN_KEY));
    console.log("After logout - User:", localStorage.getItem(this.USER_KEY));
    console.log(
      "After logout - Shop:",
      localStorage.getItem(this.ADMIN_SHOP_KEY),
    );
    console.log("After logout - user_info:", localStorage.getItem("user_info"));
    console.log("After logout - user_role:", localStorage.getItem("user_role"));
    console.log("✅ Logged out successfully");
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("auth:logout"));
    }
  }

  // Check if user is authenticated
  static isAuthenticated(): boolean {
    const token = localStorage.getItem(this.TOKEN_KEY);
    const user = localStorage.getItem(this.USER_KEY);
    return !!(token && user);
  }

  // Get current user
  static getCurrentUser(): User | null {
    const userStr = localStorage.getItem(this.USER_KEY);
    if (!userStr) return null;

    try {
      return JSON.parse(userStr);
    } catch (error) {
      console.error("Error parsing user data:", error);
      return null;
    }
  }

  // Check if user is admin/merchant
  static isAdmin(): boolean {
    const user = this.getCurrentUser();
    return user?.role === "admin" || user?.role === "merchant";
  }

  // Get auth token
  static getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  // Set admin shop
  static setAdminShop(slug: string): void {
    localStorage.setItem(this.ADMIN_SHOP_KEY, slug);
    console.log("✅ Admin shop set:", slug);
  }

  // Get admin shop slug
  static getAdminShop(): string | null {
    return localStorage.getItem(this.ADMIN_SHOP_KEY);
  }

  // Check if admin has selected a shop
  static hasAdminShop(): boolean {
    return !!this.getAdminShop();
  }

  // Get auth headers for API requests
  static getAuthHeaders(): HeadersInit {
    const token = this.getToken();
    return {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }
}
