import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AuthService } from "@shared/services/authService";
import "./Sidebar.scss";

const Sidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) => {
    if (path === "/admin") {
      return location.pathname === "/admin";
    }
    return location.pathname.startsWith(path);
  };

  const handleLogout = () => {
    AuthService.logout();
    navigate("/login");
  };

  return (
    <aside className="admin-sidebar">
      <div className="sidebar-brand">
        <div className="brand-wrapper">
          <span className="material-icons-outlined brand-icon">
            wifi_tethering
          </span>
          <div className="brand-text">
            <h1>V SMART IDEAS</h1>
            <p>Admin Dashboard</p>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <Link
          to="/admin"
          className={`nav-item ${isActive("/admin") ? "active" : ""}`}
        >
          <span className="material-icons-outlined">dashboard</span>
          Dashboard
        </Link>
        <Link
          to="/admin/products"
          className={`nav-item ${isActive("/admin/products") ? "active" : ""}`}
        >
          <span className="material-icons-outlined">inventory_2</span>
          Products
        </Link>
        <Link
          to="/admin/categories"
          className={`nav-item ${
            isActive("/admin/categories") ? "active" : ""
          }`}
        >
          <span className="material-icons-outlined">category</span>
          Categories
        </Link>
        <Link
          to="/admin/orders"
          className={`nav-item ${isActive("/admin/orders") ? "active" : ""}`}
        >
          <span className="material-icons-outlined">shopping_cart</span>
          Orders
        </Link>
        <Link
          to="/admin/customers"
          className={`nav-item ${isActive("/admin/customers") ? "active" : ""}`}
        >
          <span className="material-icons-outlined">people</span>
          Customers
        </Link>
        <Link
          to="/admin/analytics"
          className={`nav-item ${isActive("/admin/analytics") ? "active" : ""}`}
        >
          <span className="material-icons-outlined">analytics</span>
          Analytics
        </Link>
      </nav>

      <div className="sidebar-footer">
        <Link
          to="/admin/settings"
          className={`nav-item ${isActive("/admin/settings") ? "active" : ""}`}
        >
          <span className="material-icons-outlined">settings</span>
          Settings
        </Link>
        <button onClick={handleLogout} className="nav-item logout-btn">
          <span className="material-icons-outlined">logout</span>
          Logout
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
