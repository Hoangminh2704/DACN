import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./Cart.scss";
import CartItem from "../CartItem/CartItem";
import CheckCart from "../CheckCart/CheckCart";
import { ArrowRightPagination } from "@assets/svg/svg";
import { useStore } from "@shared/contexts/StoreContext"; // Import useStore
import {
  getCartFromStorage,
  type CartItem as CartItemType,
} from "@shared/utils/cartUtils";
import cartEmpty from "@assets/image/CartEmpty.png";
import { getAddresses } from "../../../../../services/customerApi";
import type { Address } from "../../../../../types/customer";
import * as cartApi from "../../../../../services/cartApi";

const CartComponent: React.FC = () => {
  const { store } = useStore(); // Lấy store từ Context
  const navigate = useNavigate();
  const { slug } = useParams();
  const [cartItems, setCartItems] = useState<CartItemType[]>([]);
  const [cartTotal, setCartTotal] = useState<number>(0);
  const [isAllSelected, setIsAllSelected] = useState<boolean>(false);
  const [customerName, setCustomerName] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [customerEmail, setCustomerEmail] = useState<string>("");
  const [nameError, setNameError] = useState<string>("");
  const [phoneError, setPhoneError] = useState<string>("");
  const [showSuccessPopup, setShowSuccessPopup] = useState<boolean>(false);
  const [currentOrderCode, setCurrentOrderCode] = useState<string>("");
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [isLoadingCart, setIsLoadingCart] = useState<boolean>(true);
  const [cartError, setCartError] = useState<string>("");
  const [cartItemIdMap, setCartItemIdMap] = useState<Map<string, string>>(
    new Map()
  ); // Map product key to cart item ID

  useEffect(() => {
    const loadCartData = async () => {
      try {
        setIsLoadingCart(true);
        setCartError("");

        const token = localStorage.getItem("auth_token");
        const storeId = store?.id;

        if (token && storeId) {
          // Logged in: fetch from API
          const response = await cartApi.getCart(storeId);
          if (response.success && response.data.cart) {
            // Create map of cart item IDs
            const idMap = new Map<string, string>();

            // Convert API cart items to CartItemType
            const apiItems: CartItemType[] = response.data.cart.items.map(
              (item: cartApi.CartItem) => {
                const itemKey = `${item.product.id}-${
                  item.selectedColor || ""
                }-${item.selectedSize || ""}`;
                idMap.set(itemKey, item.id);

                return {
                  id: item.product.id,
                  productName: item.product.productName || "",
                  productType: "", // Not available from API
                  price: item.product.price,
                  oldPrice: 0, // Not available from API
                  quantity: item.quantity,
                  imageUrl: item.product.imageUrl || "",
                  color: item.product.color || [],
                  selectedColor: item.selectedColor || "",
                  size: item.product.size || [],
                  selectedSize: item.selectedSize || "",
                  isChecked: true, // Default to checked
                  totalQuantityLeft: item.product.quantity,
                  state: "active", // Default state
                };
              }
            );

            setCartItemIdMap(idMap);
            setCartItems(apiItems);
            setCartTotal(response.data.total);
            setIsAllSelected(
              apiItems.length > 0 && apiItems.every((item) => item.isChecked)
            );
          } else {
            // No cart data from API
            setCartItemIdMap(new Map());
            setCartItems([]);
            setCartTotal(0);
            setIsAllSelected(false);
          }
        } else {
          // Not logged in: empty cart
          setCartItems([]);
          setCartTotal(0);
          setIsAllSelected(false);
        }
      } catch (error) {
        console.error("Error loading cart:", error);

        // If not logged in, don't show localStorage items
        const token = localStorage.getItem("auth_token");
        if (!token) {
          setCartItems([]);
          setCartTotal(0);
          setIsAllSelected(false);
        } else {
          // Only show error if user is logged in but API failed
          setCartError("Không thể tải giỏ hàng. Vui lòng thử lại.");
          setCartItems([]);
        }
      } finally {
        setIsLoadingCart(false);
      }
    };
    loadCartData();

    // Load thông tin user nếu đã đăng nhập
    const loadUserInfo = async () => {
      const token = localStorage.getItem("auth_token");
      const userStr = localStorage.getItem("user");

      if (token && userStr) {
        try {
          const user = JSON.parse(userStr);
          setIsLoggedIn(true);
          setCustomerName(user.fullName || user.name || user.username || "");
          setCustomerPhone(user.phoneNumber || user.phone || ""); // ✅ Fix: phoneNumber is correct field
          setCustomerEmail(user.email || "");

          // Load danh sách địa chỉ
          const addressResponse = await getAddresses();
          if (addressResponse.success && addressResponse.data) {
            setAddresses(addressResponse.data);

            // Tự động chọn địa chỉ mặc định
            const defaultAddr = addressResponse.data.find(
              (addr) => addr.isDefault
            );
            if (defaultAddr) {
              setSelectedAddressId(defaultAddr.id);
              setSelectedAddress(defaultAddr);
              // ✅ Auto-fill customerName và customerPhone từ địa chỉ đã chọn
              if (defaultAddr.name) setCustomerName(defaultAddr.name);
              if (defaultAddr.phone) setCustomerPhone(defaultAddr.phone);
            } else if (addressResponse.data.length > 0) {
              // Nếu không có địa chỉ mặc định, chọn địa chỉ đầu tiên
              const firstAddr = addressResponse.data[0];
              setSelectedAddressId(firstAddr.id);
              setSelectedAddress(firstAddr);
              // ✅ Auto-fill customerName và customerPhone từ địa chỉ đầu tiên
              if (firstAddr.name) setCustomerName(firstAddr.name);
              if (firstAddr.phone) setCustomerPhone(firstAddr.phone);
            }
          }
        } catch (error) {
          console.error("Error parsing user data:", error);
          setIsLoggedIn(false);
        }
      } else {
        setIsLoggedIn(false);
      }
    };
    loadUserInfo();

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "shopping_cart") {
        loadCartData();
      } else if (e.key === "user" || e.key === "auth_token") {
        loadUserInfo();
      }
    };
    const handleCartUpdate = () => {
      loadCartData();
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("cartUpdated", handleCartUpdate);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("cartUpdated", handleCartUpdate);
    };
  }, [store?.id]);

  const updateCartData = async () => {
    try {
      const token = localStorage.getItem("auth_token");
      const storeId = store?.id;

      if (token && storeId) {
        // Logged in: fetch from API
        const response = await cartApi.getCart(storeId);
        if (response.success && response.data.cart) {
          const idMap = new Map<string, string>();

          const apiItems: CartItemType[] = response.data.cart.items.map(
            (item: cartApi.CartItem) => {
              const itemKey = `${item.product.id}-${item.selectedColor || ""}-${
                item.selectedSize || ""
              }`;
              idMap.set(itemKey, item.id);

              return {
                id: item.product.id,
                productName: item.product.productName || "",
                productType: "",
                price: item.product.price,
                oldPrice: 0,
                quantity: item.quantity,
                imageUrl: item.product.imageUrl || "",
                color: item.product.color || [],
                selectedColor: item.selectedColor || "",
                size: item.product.size || [],
                selectedSize: item.selectedSize || "",
                isChecked: true,
                totalQuantityLeft: item.product.quantity,
                state: "active",
              };
            }
          );

          setCartItemIdMap(idMap);
          setCartItems(apiItems);
          setCartTotal(response.data.total);
          setIsAllSelected(
            apiItems.length > 0 && apiItems.every((item) => item.isChecked)
          );
        }
      } else {
        // Guest: use localStorage
        const items = getCartFromStorage();
        setCartItems(items);
        const total = items.reduce(
          (sum: number, item: CartItemType) =>
            item.isChecked ? sum + item.price * item.quantity : sum,
          0
        );
        setCartTotal(total);
        setIsAllSelected(
          items.length > 0 && items.every((item) => item.isChecked)
        );
      }
    } catch (error) {
      console.error("Error updating cart:", error);
    }
  };

  const handleSelectAll = () => {
    const newSelectAllState = !isAllSelected;
    const updatedItems = cartItems.map((item) => ({
      ...item,
      isChecked: newSelectAllState,
    }));

    setCartItems(updatedItems);
    setIsAllSelected(newSelectAllState);

    const total = updatedItems.reduce(
      (sum: number, item: CartItemType) =>
        item.isChecked ? sum + item.price * item.quantity : sum,
      0
    );
    setCartTotal(total);

    // Update localStorage for guest users
    const token = localStorage.getItem("auth_token");
    if (!token) {
      const localItems = getCartFromStorage();
      const updatedLocalItems = localItems.map((item) => ({
        ...item,
        isChecked: newSelectAllState,
      }));
      localStorage.setItem("shopping_cart", JSON.stringify(updatedLocalItems));
    }
  };

  const formatPrice = (price: number): string => {
    return price.toLocaleString("vi-VN") + "đ";
  };

  const validateForm = (): boolean => {
    // Nếu đã đăng nhập thì không cần validate form (dùng thông tin từ account)
    if (isLoggedIn) {
      return true;
    }

    // Chưa đăng nhập thì validate
    let isValid = true;

    setNameError("");
    setPhoneError("");

    if (!customerName.trim()) {
      setNameError("Vui lòng nhập họ tên của bạn");
      isValid = false;
    }

    if (!customerPhone.trim()) {
      setPhoneError(
        "Số điện thoại không đúng định dạng. Xin vui lòng nhập lại"
      );
      isValid = false;
    } else {
      const phoneRegex = /^[0-9]{10,11}$/;
      if (!phoneRegex.test(customerPhone.replace(/\s/g, ""))) {
        setPhoneError(
          "Số điện thoại không đúng định dạng. Xin vui lòng nhập lại"
        );
        isValid = false;
      }
    }

    return isValid;
  };

  const handleAddressChange = (addressId: string) => {
    setSelectedAddressId(addressId);
    const addr = addresses.find((a) => a.id === addressId);
    setSelectedAddress(addr || null);

    // ✅ Auto-fill customerName và customerPhone từ địa chỉ đã chọn
    if (addr) {
      if (addr.name) setCustomerName(addr.name);
      if (addr.phone) setCustomerPhone(addr.phone);
    }
  };

  const updateCartDisplay = (): void => {
    const cartCountElements = document.querySelectorAll(
      ".header__right-cart-count"
    );
    const count = cartItems.length;

    cartCountElements.forEach((element) => {
      if (element) {
        element.textContent = count.toString();
      }
    });

    window.dispatchEvent(new CustomEvent("cartUpdated"));
  };

  const handlePlaceOrder = async () => {
    if (!validateForm()) {
      return;
    }

    // ===== KIỂM TRA STORE =====
    if (!store || !store.id) {
      alert("Lỗi: Không xác định được cửa hàng. Vui lòng thử lại!");
      return;
    }

    try {
      // Lấy các sản phẩm đã check
      const checkedItems = cartItems.filter((item) => item.isChecked);

      if (checkedItems.length === 0) {
        alert("Vui lòng chọn ít nhất một sản phẩm để đặt hàng!");
        return;
      }

      // Kiểm tra địa chỉ giao hàng (nếu đã đăng nhập)
      if (isLoggedIn && !selectedAddress) {
        alert("Vui lòng chọn địa chỉ giao hàng!");
        return;
      }

      // Chuẩn bị dữ liệu gửi lên API
      const orderData = {
        storeId: store.id, // <--- Lấy từ Context
        customerName,
        customerPhone,
        customerEmail,
        address: selectedAddress
          ? selectedAddress.fullAddress
          : "Địa chỉ giao hàng", // Sử dụng địa chỉ đã chọn
        total: cartTotal + 20000, // Tổng tiền + phí ship
        items: checkedItems.map((item) => ({
          id: item.id,
          productName: item.productName,
          price: item.price,
          quantity: item.quantity,
          color: item.selectedColor || "",
          size: item.selectedSize || "",
        })),
      };

      console.log("📦 Sending order to API:", orderData);

      // Lấy token từ localStorage (nếu user đã đăng nhập)
      const authToken = localStorage.getItem("auth_token");

      // DEBUG: Decode token để xem userId
      if (authToken) {
        try {
          const decoded = JSON.parse(atob(authToken));
          console.log("🔍 Decoded token:", decoded);
          console.log("👤 userId from token:", decoded.userId);
        } catch (e) {
          console.error("❌ Failed to decode token:", e);
        }
      }

      // Tạo headers
      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };

      // Thêm Authorization header nếu có token
      if (authToken) {
        headers["Authorization"] = `Bearer ${authToken}`;
        console.log("🔐 Sending with auth token");
      } else {
        console.log("👤 Guest checkout (no token)");
      }

      // Gọi API tạo đơn hàng
      const response = await fetch("http://localhost:4000/api/orders", {
        method: "POST",
        headers,
        body: JSON.stringify(orderData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Đặt hàng thất bại");
      }

      const createdOrder = await response.json();
      console.log("✅ Order created:", createdOrder);

      // Set order code for popup
      setCurrentOrderCode(createdOrder.id);

      // ===== XÓA CÁC SẢN PHẨM ĐÃ ĐẶT HÀNG KHỎI GIỎ =====
      // Lọc ra các sản phẩm chưa được check (giữ lại trong giỏ)
      const remainingItems = cartItems.filter((item) => !item.isChecked);

      // Cập nhật localStorage
      localStorage.setItem("shopping_cart", JSON.stringify(remainingItems));

      console.log(`🗑️ Removed ${checkedItems.length} items from cart`);
      console.log(`📦 Remaining ${remainingItems.length} items in cart`);

      // Cập nhật UI
      setCartItems(remainingItems);
      setCartTotal(
        remainingItems.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0
        )
      );
      setIsAllSelected(false);

      // Cập nhật cart count trong header
      updateCartDisplay();

      // Hiện popup thành công
      setShowSuccessPopup(true);

      // Reset form
      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");
    } catch (error) {
      console.error("❌ Error placing order:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Có lỗi xảy ra khi đặt hàng. Vui lòng thử lại!"
      );
    }
  };

  const handleCloseSuccessPopup = () => {
    setShowSuccessPopup(false);
    setCurrentOrderCode("");
  };

  const getShopLink = (path: string) => {
    if (slug) {
      return `/shop/${slug}${path}`;
    }
    return path;
  };

  return (
    <>
      <div className="background">
        <div className="cart">
          <div className="cart__name">Giỏ hàng</div>
          {isLoadingCart ? (
            <div className="cart__loading">
              <div className="spinner"></div>
              <p>Đang tải giỏ hàng...</p>
            </div>
          ) : cartError ? (
            <div className="cart__error">
              <p>{cartError}</p>
              <button onClick={() => window.location.reload()}>Thử lại</button>
            </div>
          ) : cartItems.length > 0 ? (
            <div className="cart__content">
              <div className="cart__content-list">
                {
                  <div className="cart__header">
                    <div className="cart__header-select">
                      <input
                        className="cart__header-select-checkbox"
                        type="checkbox"
                        title="Chọn tất cả"
                        checked={isAllSelected}
                        onChange={handleSelectAll}
                      />
                      <span className="cart__header-select-text">Sản phẩm</span>
                    </div>
                    <div className="cart__header-price">Đơn giá</div>
                    <div className="cart__header-totalPrice">Số tiền</div>
                  </div>
                }
                <div className="cart__item">
                  {cartItems.length > 0 ? (
                    cartItems.map((item) => {
                      const itemKey = `${item.id}-${item.selectedColor || ""}-${
                        item.selectedSize || ""
                      }`;
                      const apiItemId = cartItemIdMap.get(itemKey);

                      return (
                        <CartItem
                          key={itemKey}
                          cartItem={item}
                          onUpdateCart={updateCartData}
                          apiItemId={apiItemId}
                        />
                      );
                    })
                  ) : (
                    <div className="cart__empty">
                      <img src={cartEmpty} alt="Giỏ hàng trống" />
                      <div className="cart__empty-text">
                        Giỏ hàng của bạn hiện đang trống
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="cart__content-info">
                <div className="Customer">
                  {/* Hiển thị form nhập thông tin khi chưa đăng nhập */}
                  {!isLoggedIn && (
                    <div className="Customer__infomation">
                      <div className="Customer__infomation-header">
                        Thông tin khách hàng
                      </div>
                      <div className="Customer__infomation-input">
                        <div className="input-field">
                          <input
                            title="Name"
                            type="text"
                            className={`Customer__infomation-input-item ${
                              nameError ? "error" : ""
                            }`}
                            placeholder="Họ tên"
                            value={customerName}
                            onChange={(e) => {
                              setCustomerName(e.target.value);
                              if (nameError) setNameError("");
                            }}
                          />
                          {nameError && (
                            <div className="error-message">
                              <span className="error-icon">!</span>
                              {nameError}
                            </div>
                          )}
                        </div>

                        <div className="input-field">
                          <input
                            title="Phone"
                            type="text"
                            className={`Customer__infomation-input-item ${
                              phoneError ? "error" : ""
                            }`}
                            placeholder="Số điện thoại"
                            value={customerPhone}
                            onChange={(e) => {
                              setCustomerPhone(e.target.value);
                              if (phoneError) setPhoneError("");
                            }}
                          />
                          {phoneError && (
                            <div className="error-message">
                              <span className="error-icon">!</span>
                              {phoneError}
                            </div>
                          )}
                        </div>

                        <input
                          title="Email"
                          type="text"
                          className="Customer__infomation-input-item"
                          placeholder="Email (Vui lòng điền email để nhận hóa đơn VAT)"
                          value={customerEmail}
                          onChange={(e) => setCustomerEmail(e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  <div className="Customer__address">
                    <div className="Customer__address-header">
                      Thông tin giao hàng
                    </div>
                    {isLoggedIn && addresses.length > 0 ? (
                      // Đã đăng nhập - Chọn địa chỉ từ danh sách
                      <div className="Customer__address-content">
                        <div className="Customer__address-selector">
                          <div className="Customer__address-selector-label">
                            <span className="material-symbols-outlined">
                              location_on
                            </span>
                            <span className="label-text">
                              Chọn địa chỉ giao hàng:
                            </span>
                          </div>
                          <select
                            title="Chọn địa chỉ giao hàng"
                            className="Customer__address-selector-dropdown"
                            value={selectedAddressId}
                            onChange={(e) =>
                              handleAddressChange(e.target.value)
                            }
                          >
                            {addresses.map((addr) => (
                              <option key={addr.id} value={addr.id}>
                                {addr.fullAddress}
                                {addr.isDefault ? " (Mặc định)" : ""}
                              </option>
                            ))}
                          </select>
                        </div>

                        {selectedAddress && (
                          <div className="Customer__address-info">
                            <div className="Customer__address-info-row">
                              <span className="label">Người nhận:</span>
                              <span className="value">
                                {selectedAddress.name}
                              </span>
                            </div>
                            <div className="Customer__address-info-row">
                              <span className="label">Số điện thoại:</span>
                              <span className="value">
                                {selectedAddress.phone}
                              </span>
                            </div>
                            <div className="Customer__address-info-row address-full">
                              <span className="label">Địa chỉ:</span>
                              <span className="value">
                                {selectedAddress.fullAddress}
                              </span>
                            </div>
                          </div>
                        )}

                        <div className="Customer__address-note">
                          <textarea
                            placeholder="Ghi chú giao hàng"
                            className="Customer__address-note-input"
                          />
                        </div>
                      </div>
                    ) : (
                      // Chưa đăng nhập - Form nhập địa chỉ thủ công
                      <div className="Customer__address-input">
                        <div className="Customer__address-input-city">
                          <input
                            type="text"
                            placeholder="Tỉnh/Thành phố"
                            className="Customer__address-input-city-input"
                          />
                          <ArrowRightPagination className="Customer__address-input-city-icon"></ArrowRightPagination>
                        </div>
                        <div className="Customer__address-input-other">
                          <div className="Customer__address-input-other-district">
                            <input
                              type="text"
                              placeholder="Quận/Huyện"
                              className="Customer__address-input-other-district-input"
                            />
                            <ArrowRightPagination className="Customer__address-input-other-district-icon"></ArrowRightPagination>
                          </div>
                          <div className="Customer__address-input-other-district">
                            <input
                              type="text"
                              placeholder="Phường"
                              className="Customer__address-input-other-district-input"
                            />
                            <ArrowRightPagination className="Customer__address-input-other-district-icon"></ArrowRightPagination>
                          </div>
                        </div>

                        <input
                          type="text"
                          placeholder="Địa chỉ"
                          className="Customer__address-input-address"
                        />
                        <textarea
                          placeholder="Ghi chú giao hàng"
                          className="Customer__address-input-note"
                        />
                      </div>
                    )}
                  </div>
                </div>
                <div className="Payment">
                  <div className="Payment__header">Thông tin thanh toán</div>
                  <div className="Payment__content">
                    <div className="Payment__content-price">
                      <div className="Payment__content-price-totalCart">
                        <div className="Payment__content-price-totalCart-label">
                          <span className="text1">Tổng tiền hàng:</span>
                          <span className="text2">
                            (Giá chưa bao gồm phí vận chuyển)
                          </span>
                        </div>
                        <div className="Payment__content-price-totalCart-value">
                          {formatPrice(cartTotal)}
                        </div>
                      </div>
                      <div className="Payment__content-price-shipping">
                        <div className="Payment__content-price-shipping-label">
                          Phí vận chuyển:
                        </div>
                        <div className="Payment__content-price-shipping-value">
                          {formatPrice(20000)}
                        </div>
                      </div>
                      <div className="Payment__content-price-afterCalculate">
                        <div className="Payment__content-price-afterCalculate-label">
                          Tổng thanh toán:
                        </div>
                        <div className="Payment__content-price-afterCalculate-value">
                          {formatPrice(cartTotal + 20000)}
                          {""}
                        </div>
                      </div>
                    </div>
                    <button
                      className="Payment__content-button"
                      onClick={handlePlaceOrder}
                    >
                      Đặt hàng
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : !localStorage.getItem("auth_token") ? (
            <div className="cart__empty">
              <img src={cartEmpty} alt="Giỏ hàng trống" />
              <div className="cart__empty-text">
                Bạn cần đăng nhập để sử dụng giỏ hàng
              </div>
              <button
                className="cart__empty-button"
                onClick={() => {
                  const currentPath = window.location.pathname;
                  localStorage.setItem("redirect_after_login", currentPath);

                  // Navigate to shop-specific auth page
                  if (slug) {
                    navigate(`/shop/${slug}/auth`);
                  } else {
                    navigate("/auth/login"); // Fallback
                  }
                }}
              >
                Đăng nhập ngay
              </button>
            </div>
          ) : (
            <div className="cart__empty">
              <img src={cartEmpty} alt="Giỏ hàng trống" />
              <div className="cart__empty-text">
                Bạn chưa có sản phẩm nào trong giỏ hàng
              </div>

              <button
                className="cart__empty-button"
                onClick={() => navigate(getShopLink("/home"))} // Thay đổi từ "/" thành getShopLink("/home")
              >
                Quay lại trang chủ
              </button>
            </div>
          )}
        </div>
      </div>

      <CheckCart
        isVisible={showSuccessPopup}
        onClose={handleCloseSuccessPopup}
        orderCode={currentOrderCode}
      />
    </>
  );
};

export default CartComponent;
