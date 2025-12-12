import React, { useState, useEffect } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { getProfile } from "../../../services/customerApi";
import type { CustomerProfile } from "../../../types/customer";
import "./CustomerLayout.scss";

const CustomerLayout: React.FC = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [showMobileMenu, setShowMobileMenu] = useState<boolean>(false);

  // Remove header padding for this page
  useEffect(() => {
    document.body.classList.add("no-header-padding");
    return () => {
      document.body.classList.remove("no-header-padding");
    };
  }, []);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const response = await getProfile();

        if (response.success && response.data) {
          setProfile(response.data);
        } else {
          console.error("Failed to load profile:", response.error);
          // Redirect to login if not authenticated
          navigate("/login");
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
        navigate("/login");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  const getAvatarText = (): string => {
    if (!profile) return "U";
    return (
      profile.fullName?.charAt(0) ||
      profile.username?.charAt(0) ||
      profile.email?.charAt(0) ||
      "U"
    ).toUpperCase();
  };

  if (loading) {
    return (
      <div className="customer-layout">
        <div className="customer-layout__loading">Đang tải...</div>
      </div>
    );
  }

  if (!profile) {
    return null;
  }

  return (
    <div className="customer-layout">
      <div className="customer-layout__container">
        {/* Mobile Menu Toggle */}
        <button
          className="customer-layout__mobile-toggle"
          onClick={() => setShowMobileMenu(!showMobileMenu)}
        >
          <span className="material-symbols-outlined">menu</span>
          <span>Menu tài khoản</span>
        </button>

        {/* Sidebar */}
        <aside
          className={`customer-layout__sidebar ${
            showMobileMenu ? "customer-layout__sidebar--open" : ""
          }`}
        >
          {/* User Info */}
          <div className="customer-layout__user">
            <div className="customer-layout__user-avatar">
              {profile.avatar ? (
                <img src={profile.avatar} alt={profile.fullName} />
              ) : (
                <div className="customer-layout__user-avatar-placeholder">
                  {getAvatarText()}
                </div>
              )}
            </div>
            <div className="customer-layout__user-info">
              <div className="customer-layout__user-name">
                {profile.fullName || profile.username}
              </div>
              <div className="customer-layout__user-email">{profile.email}</div>
            </div>
          </div>

          {/* Navigation Menu */}
          <nav className="customer-layout__nav">
            <NavLink
              to="/customer/profile"
              className={({ isActive }) =>
                `customer-layout__nav-item ${isActive ? "active" : ""}`
              }
              onClick={() => setShowMobileMenu(false)}
            >
              <span className="material-symbols-outlined">person</span>
              <span>Hồ sơ</span>
            </NavLink>

            <NavLink
              to="/customer/addresses"
              className={({ isActive }) =>
                `customer-layout__nav-item ${isActive ? "active" : ""}`
              }
              onClick={() => setShowMobileMenu(false)}
            >
              <span className="material-symbols-outlined">location_on</span>
              <span>Địa chỉ</span>
            </NavLink>

            <NavLink
              to="/customer/orders"
              className={({ isActive }) =>
                `customer-layout__nav-item ${isActive ? "active" : ""}`
              }
              onClick={() => setShowMobileMenu(false)}
            >
              <span className="material-symbols-outlined">shopping_bag</span>
              <span>Đơn mua</span>
            </NavLink>

            <NavLink
              to="/customer/password"
              className={({ isActive }) =>
                `customer-layout__nav-item ${isActive ? "active" : ""}`
              }
              onClick={() => setShowMobileMenu(false)}
            >
              <span className="material-symbols-outlined">lock</span>
              <span>Đổi mật khẩu</span>
            </NavLink>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="customer-layout__content">
          <Outlet context={{ profile, setProfile }} />
        </main>
      </div>

      {/* Mobile Menu Overlay */}
      {showMobileMenu && (
        <div
          className="customer-layout__overlay"
          onClick={() => setShowMobileMenu(false)}
        />
      )}
    </div>
  );
};

export default CustomerLayout;
