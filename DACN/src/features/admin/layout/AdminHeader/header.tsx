import React from "react";
import { useLocation } from "react-router-dom";
import "./Header.scss";

const Header: React.FC = () => {
  const location = useLocation();

  const getPageInfo = () => {
    const path = location.pathname;

    if (path === "/admin") {
      return {
        title: "Dashboard Overview",
        subtitle:
          "Welcome back! Here's what's happening with your store today.",
      };
    } else if (path.startsWith("/admin/products")) {
      return {
        title: "Products Management",
        subtitle: "Manage your product catalog and inventory",
      };
    } else if (path.startsWith("/admin/categories")) {
      return {
        title: "Categories Management",
        subtitle: "Organize your products into categories",
      };
    } else if (path.startsWith("/admin/orders")) {
      return {
        title: "Orders Management",
        subtitle: "Track and manage customer orders",
      };
    } else if (path.startsWith("/admin/customers")) {
      return {
        title: "Customers Management",
        subtitle: "View and manage your customer base",
      };
    } else if (path.startsWith("/admin/analytics")) {
      return {
        title: "Analytics & Reports",
        subtitle: "Insights and performance metrics",
      };
    } else if (path.startsWith("/admin/settings")) {
      return {
        title: "Settings",
        subtitle: "Configure your store settings",
      };
    }

    return {
      title: "Admin Panel",
      subtitle: "Manage your store",
    };
  };

  const pageInfo = getPageInfo();

  return (
    <header className="admin-header">
      <div className="header-left">
        <h1 className="page-title">{pageInfo.title}</h1>
        <p className="page-subtitle">{pageInfo.subtitle}</p>
      </div>

      <div className="header-right">
        <div className="notification-wrapper">
          <span className="material-icons-outlined icon">notifications</span>
          <span className="badge">3</span>
        </div>

        <div className="user-profile">
          <img
            src="https://ui-avatars.com/api/?name=Admin+User&background=0D8ABC&color=fff"
            alt="Admin Avatar"
            className="avatar"
          />
          <div className="user-info">
            <p className="name">Admin User</p>
            <p className="role">Administrator</p>
          </div>
          <button className="dropdown-btn">
            <span className="material-icons-outlined">expand_more</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
