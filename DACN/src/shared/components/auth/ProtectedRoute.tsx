// src/shared/components/auth/ProtectedRoute.tsx
import React from "react";
import { Navigate, useLocation } from "react-router-dom";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  requireAdmin?: boolean;
  redirectTo?: string;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requireAuth = false,
  requireAdmin = false,
  redirectTo = "/login",
}) => {
  const location = useLocation();

  // Check if user is authenticated
  const isAuthenticated = () => {
    const token = localStorage.getItem("auth_token");
    const user = localStorage.getItem("user");

    // Also check old keys for backward compatibility
    const userInfo = localStorage.getItem("user_info");
    const userRole = localStorage.getItem("user_role");

    console.log("🔍 Auth Check - Token:", token ? "exists" : "null");
    console.log("🔍 Auth Check - User:", user ? "exists" : "null");
    console.log(
      "🔍 Auth Check - user_info (old):",
      userInfo ? "exists" : "null"
    );
    console.log(
      "🔍 Auth Check - user_role (old):",
      userRole ? "exists" : "null"
    );

    // Must have BOTH new keys - old keys don't count
    const hasNewAuth = !!(token && user);

    if (!hasNewAuth && (userInfo || userRole)) {
      console.warn(
        "⚠️ Found old auth keys but no new ones - clearing old data"
      );
      localStorage.removeItem("user_info");
      localStorage.removeItem("user_role");
      localStorage.removeItem("admin_shop_slug");
    }

    return hasNewAuth;
  };

  // Check if user is admin
  const isAdmin = () => {
    const userStr = localStorage.getItem("user");
    if (!userStr) return false;

    try {
      const user = JSON.parse(userStr);
      return user.role === "admin" || user.role === "merchant";
    } catch (error) {
      console.error("Error parsing user data:", error);
      return false;
    }
  };

  // Check if admin has selected a shop
  const hasAdminShop = () => {
    const shopSlug = localStorage.getItem("admin_shop_slug");
    return !!shopSlug;
  };

  // If route requires authentication
  if (requireAuth && !isAuthenticated()) {
    console.log("❌ Not authenticated, redirecting to login");
    // Save the location they were trying to access
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  // If route requires admin role
  if (requireAdmin && !isAdmin()) {
    console.log("❌ Not admin, redirecting to login");
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If admin route but no shop selected
  if (requireAdmin && isAdmin() && !hasAdminShop()) {
    console.log("⚠️ Admin has no shop selected, redirecting to shop selection");
    return (
      <Navigate to="/admin/select-shop" state={{ from: location }} replace />
    );
  }

  // All checks passed, render children
  return <>{children}</>;
};

export default ProtectedRoute;
