import React from "react";
import { useLocation, Link } from "react-router-dom";
import { useAdmin } from "../../../../context/AdminContext";
import { AuthService } from "@shared/services/authService";
import "./Header.scss";

const Header: React.FC = () => {
  const location = useLocation();
  const { shop } = useAdmin();

  // Get breadcrumbs based on current path
  const getBreadcrumbs = () => {
    const path = location.pathname;
    const segments = path.split("/").filter(Boolean);

    const breadcrumbs = [{ label: "Home", path: "/admin" }];

    if (segments.length > 1) {
      const page = segments[1];
      const pageName = page.charAt(0).toUpperCase() + page.slice(1);
      breadcrumbs.push({ label: pageName, path: `${path}` });
    }

    return breadcrumbs;
  };

  const breadcrumbs = getBreadcrumbs();
  const user = AuthService.getCurrentUser();

  return (
    <header className="admin-header">
      <div className="header-left">
        {/* Breadcrumbs */}
        <nav className="breadcrumbs">
          {breadcrumbs.map((crumb, index) => (
            <React.Fragment key={index}>
              {index > 0 && <span className="separator">›</span>}
              <Link
                to={crumb.path}
                className={`crumb ${
                  index === breadcrumbs.length - 1 ? "active" : ""
                }`}
              >
                {crumb.label}
              </Link>
            </React.Fragment>
          ))}
        </nav>
      </div>

      <div className="header-right">
        {/* View Your Shop Button */}
        {shop && (
          <Link to={`/shop/${shop.slug}`} className="view-shop-btn">
            <span className="material-symbols-outlined">open_in_new</span>
            <span>View Your Shop</span>
          </Link>
        )}

        {/* Notifications */}
        <button className="icon-btn notification-btn">
          <span className="material-symbols-outlined">notifications</span>
          <span className="badge">3</span>
        </button>

        {/* User Profile */}
        <div className="user-profile">
          <img
            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
              user?.name || "Admin"
            )}&background=5b3cc4&color=fff`}
            alt="User Avatar"
            className="avatar"
          />
          <div className="user-info">
            <p className="name">{user?.name || "Admin User"}</p>
            <p className="role">
              {user?.role === "merchant" ? "Merchant" : "Administrator"}
            </p>
          </div>
          <button className="dropdown-btn">
            <span className="material-symbols-outlined">expand_more</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
