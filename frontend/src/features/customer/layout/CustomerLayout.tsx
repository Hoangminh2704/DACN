import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { getProfile } from "../../../services/customerApi";
import type { CustomerProfile } from "../../../types/customer";
import ProfileCompletionModal from "../components/ProfileCompletionModal";
import "./CustomerLayout.scss";

const CustomerLayout: React.FC = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [showMobileMenu, setShowMobileMenu] = useState<boolean>(false);
  const [showProfileModal, setShowProfileModal] = useState<boolean>(false);
  const [hasCheckedProfile, setHasCheckedProfile] = useState<boolean>(false);
  const [lastShop, setLastShop] = useState<{
    slug: string;
    name: string;
  } | null>(null);

  // Remove header padding for this page
  useEffect(() => {
    document.body.classList.add("no-header-padding");
    return () => {
      document.body.classList.remove("no-header-padding");
    };
  }, []);

  // Get last visited shop from localStorage
  useEffect(() => {
    // Try to get shop slug from URL first (if navigating from /shop/:slug/...)
    const currentPath = window.location.pathname;
    const shopMatch = currentPath.match(new RegExp("/\\/shop\\/([^\\/]+)"));

    if (shopMatch && shopMatch[1]) {
      // User just came from a shop page, save it
      const currentShopSlug = shopMatch[1];
      localStorage.setItem("last_visited_shop_slug", currentShopSlug);

      // Try to get shop name from URL or use slug as fallback
      const existingSlug = localStorage.getItem("last_visited_shop_slug");
      const existingName = localStorage.getItem("last_visited_shop_name");

      if (existingSlug === currentShopSlug && existingName) {
        setLastShop({ slug: currentShopSlug, name: existingName });
      } else {
        // Just use slug as name temporarily
        setLastShop({ slug: currentShopSlug, name: currentShopSlug });
      }
    } else {
      // Fallback to stored values
      const slug = localStorage.getItem("last_visited_shop_slug");
      const name = localStorage.getItem("last_visited_shop_name");
      if (slug && name) {
        setLastShop({ slug, name });
      }
    }
  }, []);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const response = await getProfile();

        if (response.success && response.data) {
          setProfile(response.data);

          // Check if profile is completed - show modal for new users
          if (!response.data.isProfileCompleted && !hasCheckedProfile) {
            // Check if modal was dismissed before
            const modalDismissed = localStorage.getItem("profile_modal_dismissed");
            if (!modalDismissed) {
              setShowProfileModal(true);
            }
            setHasCheckedProfile(true);
          }
        } else {
          console.error("Failed to load profile:", response.error);
          // Redirect to login if not authenticated
          const shopSlug = localStorage.getItem("last_visited_shop_slug");
          if (shopSlug) {
            navigate(`/shop/${shopSlug}/auth`);
          } else {
            navigate("/auth/login");
          }
        }
      } catch (error) {
        console.error("Error fetching profile:", error);
        const shopSlug = localStorage.getItem("last_visited_shop_slug");
        if (shopSlug) {
          navigate(`/shop/${shopSlug}/auth`);
        } else {
          navigate("/auth/login");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate, hasCheckedProfile]);

  const getAvatarText = (): string => {
    if (!profile) return "U";
    return (
      profile.fullName?.charAt(0) ||
      profile.username?.charAt(0) ||
      profile.email?.charAt(0) ||
      "U"
    ).toUpperCase();
  };

  const handleLogout = () => {
    // Clear all auth data
    localStorage.removeItem("auth_token");
    localStorage.removeItem("user");
    localStorage.removeItem("shopping_cart"); // Clear cart data
    localStorage.removeItem("redirect_after_login"); // Clear redirect path

    // Navigate to login page - prefer shop auth if available
    const shopSlug = localStorage.getItem("last_visited_shop_slug");
    if (shopSlug) {
      navigate(`/shop/${shopSlug}/auth`);
    } else {
      navigate("/auth/login");
    }

    // Reload to clear all state
    window.location.reload();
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
    <>
      <Helmet>
        <title>Tài Khoản Của Tôi | ShopSphere</title>
        <meta name="description" content="Quản lý tài khoản cá nhân, thông tin cá nhân, địa chỉ giao hàng và lịch sử đơn hàng tại ShopSphere." />
      </Helmet>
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
          className={`customer-layout__sidebar ${showMobileMenu ? "customer-layout__sidebar--open" : ""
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

          {/* Back to Shop Button */}
          {lastShop && (
            <div className="customer-layout__back-shop">
              <button
                className="customer-layout__back-shop-btn"
                onClick={() => {
                  navigate(`/shop/${lastShop.slug}/home`);
                  setShowMobileMenu(false);
                }}
              >
                <span className="material-symbols-outlined">storefront</span>
                <div className="customer-layout__back-shop-text">
                  <span className="customer-layout__back-shop-label">
                    Quay lại cửa hàng
                  </span>
                  <span className="customer-layout__back-shop-name">
                    {lastShop.name}
                  </span>
                </div>
                <span className="material-symbols-outlined customer-layout__back-shop-arrow">
                  arrow_forward
                </span>
              </button>
            </div>
          )}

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

            {/* Logout Button */}
            <button
              className="customer-layout__nav-item customer-layout__nav-item--logout"
              onClick={() => {
                setShowMobileMenu(false);
                handleLogout();
              }}
            >
              <span className="material-symbols-outlined">logout</span>
              <span>Đăng xuất</span>
            </button>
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

      {/* Profile Completion Modal */}
      <ProfileCompletionModal
        isOpen={showProfileModal}
        onClose={() => {
          setShowProfileModal(false);
          localStorage.setItem("profile_modal_dismissed", "true");
        }}
        onComplete={() => {
          // Refresh profile data after completion
          getProfile().then((response) => {
            if (response.success && response.data) {
              setProfile(response.data);
            }
          });
        }}
      />
    </div>
    </>
  );
};

export default CustomerLayout;
