import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./Card.scss";
import { HeartIcon, CartIcon, CartFillIcon, CloseIcon } from "@assets/svg/svg";
import { getCartItemCount, type CartItem } from "@shared/utils/cartUtils";
import * as cartApi from "../../../../services/cartApi";
import Notification from "@shared/components/ui/Notification/Notification";
import { createUniqueSlug } from "@shared/utils/slugUtils"; // 🔥 NEW: For SEO-friendly URLs

interface ProductData {
  id: number;
  productType: string;
  productName: string;
  imageUrl: string;
  oldPrice: number;
  price: number;
  state: string;
  discount?: string;
  order: number;
  type: string;
  description?: string;
  brand: string;
  size: string[];
  color: string[];
  quantity: number;
  rating?: {
    rate: number;
    count: number;
  };
}

interface CardProps {
  product: ProductData; // Nhận product từ props
}

const Card: React.FC<CardProps> = ({ product }) => {
  const [showAddToCartPopup, setShowAddToCartPopup] = useState(false);
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [showNotification, setShowNotification] = useState(false);
  const [notificationCartItem, setNotificationCartItem] =
    useState<CartItem | null>(null);
  const [isCartHovered, setIsCartHovered] = useState(false);
  const navigate = useNavigate();

  // Initialize selected color and size
  useEffect(() => {
    if (product.color && product.color.length > 0) {
      setSelectedColor(product.color[0]);
    }
    if (product.size && product.size.length > 0) {
      setSelectedSize(product.size[0]);
    }
  }, [product]);

  const handleProductClick = () => {
    // 🔥 Extract shop slug from current URL
    const currentPath = window.location.pathname;
    const pathParts = currentPath.split("/");
    const shopIndex = pathParts.indexOf("shop");
    const shopSlug =
      shopIndex >= 0 && pathParts[shopIndex + 1]
        ? pathParts[shopIndex + 1]
        : localStorage.getItem("last_visited_shop_slug") || "";

    // 🔥 NEW: Create SEO-friendly slug from product name
    // Example: "Áo Thun Cotton Nam" (ID: 267) → "ao-thun-cotton-nam-267"
    const productSlug = createUniqueSlug(product.productName, product.id);

    if (shopSlug) {
      navigate(`/shop/${shopSlug}/product/${productSlug}`);
    } else {
      // Fallback to old route if no shop slug found
      navigate(`/product/${productSlug}`);
    }
  };

  const handlePageChange = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAddToCart = () => {
    // Check if user is logged in
    const token = localStorage.getItem("auth_token");

    if (!token) {
      // Not logged in - show login prompt
      const shouldLogin = window.confirm(
        "Bạn cần đăng nhập để thêm sản phẩm vào giỏ hàng.\n\nBấm OK để chuyển đến trang đăng nhập."
      );

      if (shouldLogin) {
        // Save current page to return after login
        const currentPath = window.location.pathname;
        localStorage.setItem("redirect_after_login", currentPath);

        // Extract shop slug from current URL path
        // URL format: /shop/{slug}/...
        const pathParts = currentPath.split("/");
        const shopIndex = pathParts.indexOf("shop");
        const shopSlug =
          shopIndex >= 0 && pathParts[shopIndex + 1]
            ? pathParts[shopIndex + 1]
            : localStorage.getItem("last_visited_shop_slug") || "";

        // Redirect to shop-specific auth page
        if (shopSlug) {
          window.location.href = `/shop/${shopSlug}/auth`;
        } else {
          window.location.href = "/auth/login"; // Fallback
        }
      }
      return;
    }

    setShowAddToCartPopup(true);
  };
  const handleClosePopup = () => {
    setShowAddToCartPopup(false);
  };

  const handleColorSelect = (color: string) => {
    setSelectedColor(color);
  };

  const handleSizeSelect = (size: string) => {
    setSelectedSize(size);
  };

  const formatPrice = (price: number): string => {
    return price.toLocaleString("vi-VN");
  };

  const handleConfirmAddToCart = async () => {
    const cartItem = {
      id: product.id,
      productName: product.productName,
      productType: product.productType,
      imageUrl: product.imageUrl,
      price: product.price,
      oldPrice: product.oldPrice,
      size: product.size,
      color: product.color,
      selectedColor: selectedColor,
      selectedSize: selectedSize,
      quantity: 1,
      totalQuantityLeft: product.quantity,
      state: product.state,
      isChecked: true,
    };

    try {
      // User must be logged in to reach here (checked in handleAddToCart)
      console.log("📦 Adding to cart via API:", {
        productId: product.id,
        quantity: 1,
        selectedColor: selectedColor || null,
        selectedSize: selectedSize || null,
      });

      const response = await cartApi.addToCart({
        productId: product.id,
        quantity: 1,
        selectedColor: selectedColor || null,
        selectedSize: selectedSize || null,
      });

      console.log("✅ API Response:", response);

      updateCartDisplay();
      // Dispatch event to update Header cart count
      window.dispatchEvent(new Event("cartUpdated"));
      setShowAddToCartPopup(false);
      setNotificationCartItem(cartItem);
      setShowNotification(true);
    } catch (error) {
      console.error("❌ Error adding to cart:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Lỗi không xác định";
      alert(`Không thể thêm sản phẩm vào giỏ hàng.\n\nLỗi: ${errorMessage}`);
      setShowAddToCartPopup(false);
    }
  };

  const handleCloseNotification = () => {
    setShowNotification(false);
    setNotificationCartItem(null);
  };
  const renderOldPrice = () => {
    if (product?.discount) {
      return (
        <div className="product__content-list-item-oldPrice">
          {formatPrice(product.oldPrice || 0)}đ
        </div>
      );
    }
  };
  const renderPrice = () => {
    if (product?.state === "sold") {
      return (
        <div className="product__content-list-item-price">
          <span className="product-price sold">Hết hàng</span>
        </div>
      );
    }
    if (product?.state === "contact") {
      return (
        <div className="product__content-list-item-price">
          <span className="product-price">Liên hệ</span>
        </div>
      );
    }
    return (
      <div className="product__content-list-item-price">
        <span className="product-price">
          {formatPrice(product?.price || 0)}
        </span>
        <span className="product-currency">đ</span>
      </div>
    );
  };

  function updateCartDisplay(): void {
    const cartCountElements = document.querySelectorAll(
      ".header__right-cart-count"
    );
    const count = getCartItemCount();

    cartCountElements.forEach((element) => {
      if (element) {
        element.textContent = count.toString();
      }
    });
  }

  // Calculate discount percentage
  const calculateDiscount = (): string | null => {
    if (product.oldPrice > product.price && product.price > 0) {
      const discountPercent = Math.round(
        ((product.oldPrice - product.price) / product.oldPrice) * 100
      );
      return `${discountPercent}%`;
    }
    return null;
  };

  const discountPercentage = calculateDiscount();

  return (
    <div className="product__content-list-item">
      {/* Discount Badge */}
      {discountPercentage && (
        <div className="product__content-list-item-discount-badge">
          -{discountPercentage}
        </div>
      )}
      <div className="product__content-list-item-title">
        <span className="product-type">{product.productType}</span>
        <span
          className="product-name clickable"
          data-full-name={product.productName} // Thêm attribute để hiển thị tooltip
          onClick={() => {
            handleProductClick();
            handlePageChange();
          }}
        >
          {product.productName}
        </span>
      </div>
      <div
        className="product__content-list-item-image clickable"
        onClick={() => {
          handleProductClick();
          handlePageChange();
        }}
      >
        <img src={product.imageUrl} alt={product.productName} />
      </div>
      <div className="product__content-list-item-footer">
        <div className="product__content-list-item-price-wrapper">
          {product.oldPrice > product.price && (
            <div className="product__content-list-item-oldPrice">
              {formatPrice(product.oldPrice)}đ
            </div>
          )}
          {renderPrice()}
        </div>
        <div className="product__content-list-item-active">
          <HeartIcon className="product__content-list-item-heart-icon" />
          <div
            className="product__content-list-item-cart-icon"
            onClick={handleAddToCart}
            onMouseEnter={() => setIsCartHovered(true)}
            onMouseLeave={() => setIsCartHovered(false)}
          >
            {isCartHovered ? (
              <CartFillIcon className="product__content-list-item-cart-icon" />
            ) : (
              <CartIcon className="product__content-list-item-cart-icon" />
            )}
          </div>

          {isCartHovered ? (
            <div className="product__content-list-item-popup">
              <div className="product__content-list-item-popup-inner">
                Thêm vào giỏ hàng
              </div>
              <div className="product__content-list-item-popup-footer"></div>
            </div>
          ) : null}
        </div>
      </div>
      {product.discount && (
        <div className="product__content-list-item-discount">
          {product.discount}
        </div>
      )}

      {showAddToCartPopup && (
        <div className="add-to-cart-overlay">
          <div className="add-to-cart-popup">
            <div className="add-to-cart-header">
              <h3>Thêm vào giỏ hàng</h3>
              <button
                title="close button"
                className="close-btn"
                onClick={handleClosePopup}
              >
                <CloseIcon fill="#858F9B" />
              </button>
            </div>
            <div className="add-to-cart-content">
              <div className="product__selected-img">
                <img src={product.imageUrl} alt={product.productName} />
              </div>
              <div className="product__selected-info">
                <div className="product__selected-info-nonact">
                  <div className="product__selected-info-nonact-name">
                    {product.productName}
                  </div>
                  <div className="product__selected-info-nonact-oldPrice">
                    {formatPrice(product.oldPrice || 0)}đ
                  </div>
                  <div className="product__selected-info-nonact-currentPrice">
                    {formatPrice(product.price || 0)}đ
                  </div>
                </div>
                <div className="product__selected-info-act">
                  {/* Màu sắc - chỉ hiển thị nếu có */}
                  {product.color && product.color.length > 0 && (
                    <div className="product__selected-info-act-color">
                      <div className="product__selected-info-act-color-label">
                        Màu sắc
                      </div>
                      <div className="product__selected-info-act-color-box">
                        {product.color.map((color, index) => (
                          <div
                            key={index}
                            className={`product__selected-info-act-color-box-item  ${
                              selectedColor === color ? "selected" : ""
                            }`}
                            onClick={() => handleColorSelect(color)}
                            style={{ backgroundColor: color }}
                          ></div>
                        ))}
                      </div>
                    </div>
                  )}
                  {/* Kích thước - chỉ hiển thị nếu có */}
                  {product.size && product.size.length > 0 && (
                    <div className="product__selected-info-act-size">
                      <div className="product__selected-info-act-size-label">
                        Kích thước
                      </div>
                      <div className="product__selected-info-act-size-box">
                        {product.size.map((size, index) => (
                          <div
                            key={index}
                            className={`product__selected-info-act-size-box-item ${size.toLowerCase()} ${
                              selectedSize === size ? "selected" : ""
                            }`}
                            onClick={() => handleSizeSelect(size)}
                          >
                            {size}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="add-to-cart-actions">
              <button className="cancel-btn" onClick={handleClosePopup}>
                Hủy
              </button>
              <button className="confirm-btn" onClick={handleConfirmAddToCart}>
                Thêm vào giỏ hàng
              </button>
            </div>
          </div>
        </div>
      )}
      {showNotification && notificationCartItem && (
        <Notification
          cartItem={notificationCartItem}
          onClose={handleCloseNotification}
        />
      )}
    </div>
  );
};

export default Card;
