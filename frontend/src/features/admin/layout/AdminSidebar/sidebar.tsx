import React, { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import { AuthService } from "@shared/services/authService";
import { useAdmin } from "@shared/contexts/AdminContext";
import axios from "axios";
import "./Sidebar.scss";

interface SidebarProps {
  collapsed: boolean;
  onToggle: (collapsed: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle }) => {
  const { shop } = useAdmin();
  const [pendingOrdersCount, setPendingOrdersCount] = useState<number>(0);

  // Fetch pending orders count
  useEffect(() => {
    const fetchPendingCount = async () => {
      if (!shop?.id) return;

      try {
        const response = await axios.get(
          `http://localhost:4000/api/orders/pending-count?storeId=${shop.id}`,
        );
        if (response.data.success) {
          setPendingOrdersCount(response.data.count);
        }
      } catch (error) {
        console.error("Error fetching pending orders count:", error);
      }
    };

    fetchPendingCount();

    // Refresh every 30 seconds
    const interval = setInterval(fetchPendingCount, 30000);
    return () => clearInterval(interval);
  }, [shop?.id]);

  const handleLogout = () => {
    AuthService.logout();
    // Replace current history entry and redirect to login to prevent back-navigation
    window.location.replace("/login");
  };

  return (
    <aside className={`admin-sidebar ${collapsed ? "collapsed" : ""}`}>
      {/* Sidebar Header - Brand */}
      <div className="sidebar-header">
        <div className="brand">
          <span className="material-symbols-outlined brand-icon">
            storefront
          </span>
          {!collapsed && (
            <div className="brand-text">
              <h1 className="brand-name">ShopSphere</h1>
              <p className="brand-subtitle">Admin Panel</p>
            </div>
          )}
        </div>
        <button
          className="toggle-btn"
          onClick={() => onToggle(!collapsed)}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <span className="material-symbols-outlined">
            {collapsed ? "chevron_right" : "chevron_left"}
          </span>
        </button>
      </div>

      {/* Navigation Menu */}
      <nav className="sidebar-nav">
        <div className="nav-section">
          <NavLink
            to="/admin"
            end
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            <span className="material-symbols-outlined nav-icon">home</span>
            {!collapsed && <span className="nav-label">Dashboard</span>}
          </NavLink>

          <NavLink
            to="/admin/orders"
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            <span className="material-symbols-outlined nav-icon">receipt</span>
            {!collapsed && <span className="nav-label">Orders</span>}
            {!collapsed && pendingOrdersCount > 0 && (
              <span className="nav-badge">{pendingOrdersCount}</span>
            )}
          </NavLink>

          <NavLink
            to="/admin/products"
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            <span className="material-symbols-outlined nav-icon">
              inventory_2
            </span>
            {!collapsed && <span className="nav-label">Products</span>}
          </NavLink>

          <NavLink
            to="/admin/categories"
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            <span className="material-symbols-outlined nav-icon">category</span>
            {!collapsed && <span className="nav-label">Categories</span>}
          </NavLink>

          <NavLink
            to="/admin/customers"
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            <span className="material-symbols-outlined nav-icon">group</span>
            {!collapsed && <span className="nav-label">Customers</span>}
          </NavLink>

          <NavLink
            to="/admin/policies"
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            <span className="material-symbols-outlined nav-icon">
              description
            </span>
            {!collapsed && <span className="nav-label">Policies</span>}
          </NavLink>

          <NavLink
            to="/admin/appearance"
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            <span className="material-symbols-outlined nav-icon">palette</span>
            {!collapsed && <span className="nav-label">Appearance</span>}
          </NavLink>

          <NavLink
            to="/admin/settings/chatbot"
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            <span className="material-symbols-outlined nav-icon">
              smart_toy
            </span>
            {!collapsed && <span className="nav-label">AI Chatbot</span>}
          </NavLink>
        </div>

        {/* Footer Navigation */}
        <div className="nav-section nav-footer">
          <NavLink
            to="/admin/settings"
            end
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            <span className="material-symbols-outlined nav-icon">settings</span>
            {!collapsed && <span className="nav-label">Settings</span>}
          </NavLink>
        </div>
      </nav>

      {/* Shop Info Footer */}
      {!collapsed && shop && (
        <div className="sidebar-shop-info">
          <div className="shop-avatar">
            {shop.logoUrl ? (
              <img src={shop.logoUrl} alt={shop.name} />
            ) : (
              <span className="material-symbols-outlined">store</span>
            )}
          </div>
          <div className="shop-details">
            <p className="shop-name">{shop.name}</p>
            <p className="shop-slug">/{shop.slug}</p>
          </div>
        </div>
      )}

      {/* Logout Button - Bottom */}
      <button onClick={handleLogout} className="sidebar-logout-btn">
        <span className="material-symbols-outlined nav-icon">logout</span>
        {!collapsed && <span className="nav-label">Logout</span>}
      </button>
    </aside>
  );
};

export default Sidebar;
