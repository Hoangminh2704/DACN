import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import "./Header.scss";
import logo from "@assets/image/logo.png";
import { SearchIcon, CartIcon, DownIcon, RightIcon, SpinnerIcon } from "@assets/svg/svg";
import { getCartItemCount } from "@shared/utils/cartUtils";
import { getCartCount } from "../../../../services/cartApi";
import PopupHoverCart from "@shared/components/feedback/PopupHoverCart/PopupHoverCart";
import { useStore } from "@shared/contexts/StoreContext";

interface SearchProduct {
  id: number;
  productName?: string;
  name?: string;
  imageUrl?: string;
  image?: string;
  price?: number;
}

interface User {
  username?: string;
  email?: string;
}

const Header: React.FC = () => {
  const { store, loading: storeLoading } = useStore();
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [activeItem, setActiveItem] = useState<number>(-1);
  const [showCartPopup, setShowCartPopup] = useState<boolean>(false);
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [cartCount, setCartCount] = useState<number>(getCartItemCount());
  const [menuItems, setMenuItems] = useState<
    Array<{ id: number; name: string; hasIcon: boolean }>
  >([]);

  // Search state
  const [searchKeyword, setSearchKeyword] = useState<string>("");
  const [searchResults, setSearchResults] = useState<SearchProduct[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [showDropdown, setShowDropdown] = useState<boolean>(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch categories from database
  useEffect(() => {
    const fetchCategories = async () => {
      if (!store || !store.id) return;

      try {
        const response = await fetch(
          `http://localhost:4000/api/stores/${store.id}/categories?isActive=true`
        );
        if (!response.ok) throw new Error("Failed to fetch categories");
        const data = await response.json();

        // Map categories to menu items format
        const categoryItems = data.map((cat: { name: string }, index: number) => ({
          id: index,
          name: cat.name,
          hasIcon: true,
        }));

        setMenuItems(categoryItems);
      } catch (err) {
        console.error("Error fetching categories:", err);
        // Fallback to empty array
        setMenuItems([]);
      }
    };

    fetchCategories();
  }, [store?.id]);

  useEffect(() => {
    const updateCartCount = async () => {
      const token = localStorage.getItem("auth_token");

      if (token && store?.id) {
        // User đã đăng nhập - fetch từ API
        try {
          const count = await getCartCount(store.id);
          setCartCount(count);
        } catch (error) {
          console.error("Failed to fetch cart count from API:", error);
          // Fallback to localStorage
          setCartCount(getCartItemCount());
        }
      } else {
        // Guest user - dùng localStorage
        setCartCount(getCartItemCount());
      }
    };

    updateCartCount();

    // Listen for cart updates
    window.addEventListener("storage", updateCartCount);
    window.addEventListener("cartUpdated", updateCartCount);

    return () => {
      window.removeEventListener("storage", updateCartCount);
      window.removeEventListener("cartUpdated", updateCartCount);
    };
  }, [store?.id]);

  const handleItemHover = (itemId: number) => {
    setActiveItem(itemId);
  };

  const handleCategoryMouseLeave = () => {
    setActiveItem(-1); // Reset cho highlight khi rời khỏi khu vực danh mục
  };

  const handleCategoryClick = (categoryName: string) => {
    navigate(getShopLink(`/products?type=${encodeURIComponent(categoryName)}`));
    handlePageChange();
  };

  const handleCartMouseEnter = () => {
    setShowCartPopup(true);
  };

  const handleCartMouseLeave = () => {
    setShowCartPopup(false);
  };

  const handleMenuToggle = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  // const isActiveRoute = (path: string) => {
  //   return location.pathname === path;
  // };
  const handlePageChange = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Helper function để tạo link với shop prefix
  const getShopLink = (path: string) => {
    if (slug) {
      return `/shop/${slug}${path}`;
    }
    return path; // Fallback nếu không có slug (ví dụ: landing page)
  };

  // Format price
  const formatPrice = (price: number) => {
    return price.toLocaleString("vi-VN") + "đ";
  };

  // AJAX Search
  const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchKeyword(value);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (value.trim().length < 2) {
      setSearchResults([]);
      setShowDropdown(false);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const storeId = store?.id;
        const res = await fetch(
          `/api/products?storeId=${storeId}&search=${encodeURIComponent(value)}&limit=8`
        );
        const data = await res.json();
        const products = Array.isArray(data) ? data : data.products || [];
        setSearchResults(products.slice(0, 8));
        setShowDropdown(products.length > 0);
      } catch (err) {
        console.error("Search error:", err);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const keyword = searchKeyword.trim();
    setShowDropdown(false);
    if (keyword) {
      navigate(getShopLink(`/products?search=${encodeURIComponent(keyword)}`));
      setSearchKeyword("");
      handlePageChange();
    }
  };

  const handleResultClick = (productId: number) => {
    setShowDropdown(false);
    setSearchKeyword("");
    navigate(getShopLink(`/product/${productId}`));
    handlePageChange();
  };

  // Auth state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [showUserMenu, setShowUserMenu] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("user");
      if (raw) setCurrentUser(JSON.parse(raw));
    } catch {
      setCurrentUser(null);
    }
  }, [location.pathname]);

  const handleLoginClick = () => {
    navigate(getShopLink("/auth"));
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    setCurrentUser(null);
    setShowUserMenu(false);
    window.location.reload();
  };

  return (
    <header>
      <div className="header__background">
        <div className="header">
          <div className="header__nav">
            <div className="header__logo">
              <button
                title="hamburger"
                type="button"
                className={`header-hamberger-mobile header-hamberger-mobile--htx ${
                  isMenuOpen ? "is-active" : ""
                }`}
                onClick={handleMenuToggle}
              >
                <span className="header-hamberger-mobile-line"></span>
              </button>
              <Link
                to="/"
                onClick={handlePageChange}
                className="header__logo-link"
              >
                {/* 3. Logic hiển thị Logo động */}
                {storeLoading ? (
                  <img src={logo} alt="Loading..." />
                ) : store?.logoUrl ? (
                  <img src={store.logoUrl} alt={store.name} />
                ) : (
                  <span className="store-name-text">
                    {store?.name || "BK Smart Home"}
                  </span>
                )}
              </Link>
            </div>
            <div className="header__right">
              <div className="header__right-search" ref={searchRef}>
                <form className="header__right-search-form" onSubmit={handleSearch}>
                  <input
                    className="header__right-search-input"
                    type="text"
                    placeholder="Tìm kiếm sản phẩm..."
                    value={searchKeyword}
                    onChange={handleSearchInputChange}
                    onFocus={() => searchResults.length > 0 && setShowDropdown(true)}
                  />
                  {isSearching && (
                    <div className="header__right-search-spinner">
                      <SpinnerIcon />
                    </div>
                  )}
                  <button
                    type="submit"
                    className="header__right-search-button"
                    title="Tìm kiếm"
                    aria-label="Tìm kiếm"
                  >
                    <SearchIcon className="header__search-icon" />
                  </button>
                </form>

                {/* Search Dropdown */}
                {showDropdown && searchResults.length > 0 && (
                  <div className="header__right-search-dropdown">
                    {searchResults.map((product) => (
                      <div
                        key={product.id}
                        className="search-dropdown__item"
                        onClick={() => handleResultClick(product.id)}
                      >
                        <img
                          src={product.imageUrl || product.image || "/placeholder.png"}
                          alt={product.productName || product.name}
                          className="search-dropdown__item-image"
                        />
                        <div className="search-dropdown__item-info">
                          <div className="search-dropdown__item-name">
                            {product.productName || product.name}
                          </div>
                          <div className="search-dropdown__item-price">
                            {formatPrice(product.price || 0)}
                          </div>
                        </div>
                      </div>
                    ))}
                    <div
                      className="search-dropdown__footer"
                      onClick={handleSearch}
                    >
                      Xem tất cả kết quả cho "{searchKeyword}"
                    </div>
                  </div>
                )}
              </div>
              <div className="header__right-actions">
                <div className="header__right-login">
                  {!currentUser ? (
                    <button
                      className="header__right-login-button"
                      onClick={handleLoginClick}
                    >
                      Đăng nhập
                    </button>
                  ) : (
                    <div className="header__right-user">
                      <button
                        className="header__right-user-btn"
                        onClick={() => setShowUserMenu(!showUserMenu)}
                        aria-label="User menu"
                      >
                        <div className="avatar">
                          {(currentUser.username || currentUser.email || "U")
                            .charAt(0)
                            .toUpperCase()}
                        </div>
                      </button>
                      {showUserMenu && (
                        <div className="header__right-user-menu">
                          <div className="user-name">
                            {currentUser.username || currentUser.email}
                          </div>
                          <div className="user-email">{currentUser.email}</div>
                          <button
                            onClick={() => {
                              navigate("/customer/profile");
                              setShowUserMenu(false);
                            }}
                          >
                            Hồ sơ
                          </button>
                          <button
                            onClick={() => {
                              // Save current shop slug before navigating
                              if (slug) {
                                localStorage.setItem(
                                  "last_visited_shop_slug",
                                  slug
                                );
                              }
                              navigate("/my-orders");
                              setShowUserMenu(false);
                            }}
                          >
                            Đơn hàng của tôi
                          </button>
                          <button onClick={handleLogout}>Đăng xuất</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div
                  className="header__right-cart-container"
                  onMouseEnter={handleCartMouseEnter}
                  onMouseLeave={handleCartMouseLeave}
                >
                  <Link
                    to={getShopLink("/cart")} // Thay đổi từ "/cart" thành getShopLink("/cart")
                    className="header__right-cart"
                    onClick={handlePageChange}
                  >
                    <CartIcon className="header__right-cart-icon" />
                    <div className="header__right-cart-count">{cartCount}</div>
                  </Link>
                  {showCartPopup && (
                    <div
                      className={`popup-hover-cart ${
                        showCartPopup ? "popup-hover-cart--active" : ""
                      }`}
                    >
                      <PopupHoverCart />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="header__element">
            <div className="header__element-left">
              <div className="header__element-left-top active">
                Danh mục sản phẩm
              </div>
              <div
                className="header__element-left-bottom"
                onMouseLeave={handleCategoryMouseLeave}
              >
                {menuItems.map((item) => (
                  <div
                    key={item.id}
                    className={`header__element-left-bottom-item ${
                      activeItem === item.id ? "active" : ""
                    }`}
                    onMouseEnter={() => handleItemHover(item.id)}
                    onClick={() => handleCategoryClick(item.name)}
                    style={{ cursor: "pointer" }}
                  >
                    {activeItem === item.id && (
                      <div className="header__element-left-bottom-active"></div>
                    )}
                    <span>{item.name}</span>
                    {item.hasIcon && (
                      <RightIcon className="header__element-left-bottom-item-icon" />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="header__element-right">
              <Link
                to={getShopLink("/home")}
                onClick={handlePageChange}
                className={`header__element-right-option ${
                  location.pathname.includes("/home") ? "active" : ""
                }`}
              >
                <span>Trang chủ</span>
              </Link>
              <Link
                to={getShopLink("/about")}
                onClick={handlePageChange}
                className={`header__element-right-option ${
                  location.pathname.includes("/about") ? "active" : ""
                }`}
              >
                <span>Giới thiệu</span>
              </Link>
              <Link
                to={getShopLink("/products")}
                onClick={handlePageChange}
                className={`header__element-right-option ${
                  location.pathname.includes("/products") ? "active" : ""
                }`}
              >
                <span>Sản phẩm</span>
                <DownIcon className="header__element-right-option-icon" />
              </Link>
              {/* <Link
                to={getShopLink("/about")}
                onClick={handlePageChange}
                className={`header__element-right-option ${location.pathname.includes("/about") ? "active" : ""
                  }`}
              >
                <span>Tin tức</span>
                <DownIcon className="header__element-right-option-icon" />
              </Link> */}
              <Link
                to={getShopLink("/promotion")}
                onClick={handlePageChange}
                className={`header__element-right-option ${
                  location.pathname.includes("/promotion") ? "active" : ""
                }`}
              >
                <span>Khuyến mãi</span>
              </Link>
              <Link
                to={getShopLink("/orders")}
                onClick={handlePageChange}
                className={`header__element-right-option ${
                  location.pathname.includes("/orders") ? "active" : ""
                }`}
              >
                <span>Đơn hàng</span>
              </Link>
              <Link
                to={getShopLink("/contact")}
                onClick={handlePageChange}
                className={`header__element-right-option special ${
                  location.pathname.includes("/contact") ? "active" : ""
                }`}
              >
                <span>Liên hệ</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div
        className={`mobileMenu-overlay ${
          isMenuOpen ? "mobileMenu-overlay--active" : ""
        }`}
        onClick={() => setIsMenuOpen(false)}
      ></div>

      <div className={`mobileMenu ${isMenuOpen ? "mobileMenu--active" : ""}`}>
        <div className="mobileMenu-header">
          <button
            title="close menu"
            className="mobileMenu-close"
            onClick={() => setIsMenuOpen(false)}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 20 20"
              fill="none"
            >
              <path
                d="M15 5L5 15M5 5L15 15"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <div className="mobileMenu-content">
          <div className="mobileMenu-main">
            <Link
              to={getShopLink("/home")}
              className={`mobileMenu-item ${
                location.pathname.includes("/home") ? "active" : ""
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              Trang chủ
            </Link>
            <Link
              to={getShopLink("/about")}
              className={`mobileMenu-item ${
                location.pathname.includes("/about") ? "active" : ""
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              Giới thiệu
            </Link>
            <Link
              to={getShopLink("/products")}
              className={`mobileMenu-item ${
                location.pathname.includes("/products") ? "active" : ""
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              <span>Sản phẩm</span>
              <RightIcon className="mobileMenu-arrow" />
            </Link>
            <Link
              to={getShopLink("/about")}
              className={`mobileMenu-item ${
                location.pathname.includes("/about") ? "active" : ""
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              <span>Tin tức</span>
              <RightIcon className="mobileMenu-arrow" />
            </Link>
            <Link
              to={getShopLink("/promotion")}
              className={`mobileMenu-item ${
                location.pathname.includes("/promotion") ? "active" : ""
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              <span>Khuyến mãi</span>
            </Link>
            <Link
              to={getShopLink("/orders")}
              className={`mobileMenu-item ${
                location.pathname.includes("/orders") ? "active" : ""
              }`}
              onClick={() => setIsMenuOpen(false)}
            >
              <span>Đơn hàng</span>
            </Link>
          </div>

          <div className="mobileMenu-category">
            <div className="mobileMenu-category-title">Danh mục sản phẩm</div>
            <div className="mobileMenu-category-item">
              Bộ điều khiển trung tâm
            </div>
            <div className="mobileMenu-category-item ">
              <span>Rèm cửa thông minh</span>
              <RightIcon className="mobileMenu-arrow" />
            </div>
            <div className="mobileMenu-category-item ">
              <span>Khóa cửa cao cấp</span>
              <RightIcon className="mobileMenu-arrow" />
            </div>
            <div className="mobileMenu-category-item ">
              <span>Ổ cắm cao cấp</span>
              <RightIcon className="mobileMenu-arrow" />
            </div>
            <div className="mobileMenu-category-item ">
              <span>Công tắc thông minh</span>
              <RightIcon className="mobileMenu-arrow" />
            </div>
            <div className="mobileMenu-category-item ">
              <span>Đèn thông minh</span>
              <RightIcon className="mobileMenu-arrow" />
            </div>
            <div className="mobileMenu-category-item ">
              <span>Thiết bị phụ trợ khác</span>
              <RightIcon className="mobileMenu-arrow" />
            </div>
          </div>

          <div className="mobileMenu-footer">
            <Link
              to={getShopLink("/contact")} // Thay đổi từ "/contact" thành getShopLink("/contact")
              className="mobileMenu-contact-btn"
              onClick={() => setIsMenuOpen(false)}
            >
              Liên hệ
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
