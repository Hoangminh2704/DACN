import React, { useState, useEffect } from "react";
import "./PopupHoverCart.scss";
import { Link } from "react-router-dom";
import {
  getCartFromStorage,
  removeFromCart,
  getCartItemCount,
  type CartItem,
} from "@shared/utils/cartUtils";
import { getCart } from "../../../../services/cartApi";
import { useStore } from "@shared/contexts/StoreContext";
import cartEmpty from "@assets/image/CartEmpty.png";
import { useNavigate } from "react-router-dom";

const PopupHoverCart: React.FC = () => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const { store } = useStore();
  const navigate = useNavigate();

  const handleProductClick = (id: number) => {
    // 🔥 FIX: Extract shop slug from current URL
    const currentPath = window.location.pathname;
    const pathParts = currentPath.split("/");
    const shopIndex = pathParts.indexOf("shop");
    const shopSlug =
      shopIndex >= 0 && pathParts[shopIndex + 1]
        ? pathParts[shopIndex + 1]
        : localStorage.getItem("last_visited_shop_slug") || "";

    if (shopSlug) {
      navigate(`/shop/${shopSlug}/product/${id}`);
    } else {
      navigate(`/product/${id}`);
    }
  };

  useEffect(() => {
    const loadCart = async () => {
      const token = localStorage.getItem("auth_token");

      if (token && store?.id) {
        // User đã đăng nhập - fetch từ API
        try {
          const response = await getCart(store.id);
          if (response.success && response.data.cart) {
            // Convert API cart items to CartItem format
            const apiItems: CartItem[] = response.data.cart.items.map(
              (item) => ({
                id: item.product.id,
                productName: item.product.productName || "",
                productType: "",
                imageUrl: item.product.imageUrl || "",
                price: item.product.price,
                oldPrice: item.product.price,
                color: item.product.color || [],
                selectedColor: item.selectedColor || undefined,
                size: item.product.size || [],
                selectedSize: item.selectedSize || undefined,
                quantity: item.quantity,
                totalQuantityLeft: item.product.quantity,
                state: "",
                isChecked: false,
              })
            );
            setCartItems(apiItems);
          }
        } catch (error) {
          console.error("Failed to fetch cart from API:", error);
          // Fallback to localStorage
          setCartItems(getCartFromStorage());
        }
      } else {
        // Guest user - dùng localStorage
        setCartItems(getCartFromStorage());
      }
    };

    loadCart();
  }, [store?.id]);

  const handlePageChange = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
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

  const handleRemoveItem = (item: CartItem) => {
    console.log("Remove item from popup");
    removeFromCart(item.id, item.selectedColor, item.selectedSize);
    setCartItems(getCartFromStorage());
    updateCartDisplay();

    window.dispatchEvent(new CustomEvent("cartUpdated"));
  };

  return (
    <div className="header--search-hover active">
      <div className="header--search-hover-header">Giỏ hàng</div>
      <div className="header--search-hover-body">
        {cartItems.length > 0 ? (
          cartItems.map((item) => (
            <div
              key={`${item.id}-${item.selectedColor}-${item.selectedSize}`}
              className="header--search-hover-item"
            >
              <div className="header--search-hover-item-content">
                <img
                  src={item.imageUrl}
                  alt={item.productName}
                  className="header--search-hover-item-image"
                  onClick={() => {
                    handleProductClick(item.id);
                    handlePageChange();
                  }}
                />
                <div className="header--search-hover-item-info">
                  <div className="header--search-hover-item-overall">
                    <h1
                      className="header--search-hover-item-title"
                      onClick={() => {
                        handleProductClick(item.id);
                        handlePageChange();
                      }}
                    >
                      {item.productName}
                    </h1>
                    <div className="header--search-hover-item-price">
                      {item.price.toLocaleString("vi-VN")} đ
                    </div>
                  </div>
                  <div className="header--search-hover-item-option">
                    <div className="header--search-hover-item-size">
                      {item.selectedColor} - {item.selectedSize}
                    </div>
                    <div className="header--search-hover-item-quantity">
                      x{item.quantity}
                    </div>
                  </div>
                </div>

                <button
                  title="remove item"
                  className="header--search-hover-item-remove"
                  onClick={() => handleRemoveItem(item)}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                  >
                    <path
                      d="M4.26665 12.6663L3.33331 11.733L7.06665 7.99967L3.33331 4.26634L4.26665 3.33301L7.99998 7.06634L11.7333 3.33301L12.6666 4.26634L8.93331 7.99967L12.6666 11.733L11.7333 12.6663L7.99998 8.93301L4.26665 12.6663Z"
                      fill="currentColor"
                    ></path>
                  </svg>
                </button>
              </div>
              <div className="header--search-hover-item-divider"></div>
            </div>
          ))
        ) : (
          <div className="header--search-hover-empty">
            <img src={cartEmpty} alt="Giỏ hàng trống" />
            <div className="header--search-hover-empty-text">
              Chưa có sản phẩm nào
            </div>
          </div>
        )}
      </div>
      <button
        className="header--search-hover-button"
        onClick={() => {
          const currentPath = window.location.pathname;
          const pathParts = currentPath.split("/");
          const shopIndex = pathParts.indexOf("shop");
          const shopSlug =
            shopIndex >= 0 && pathParts[shopIndex + 1]
              ? pathParts[shopIndex + 1]
              : localStorage.getItem("last_visited_shop_slug") || "";

          if (shopSlug) {
            navigate(`/shop/${shopSlug}/cart`);
          } else {
            navigate("/cart");
          }
        }}
      >
        Xem giỏ hàng
      </button>
    </div>
  );
};

export default PopupHoverCart;
