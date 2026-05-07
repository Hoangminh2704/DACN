import { useState, useEffect } from "react";
import "./ProductDetailModern.scss";
import { MinusIcon, PlusIcon } from "@assets/svg/svg";
import { getCartItemCount, type CartItem } from "@shared/utils/cartUtils";
import * as cartApi from "../../../../../services/cartApi";
import Notification from "@shared/components/ui/Notification/Notification";

// Types
export interface ProductVariant {
  id?: string;
  sku: string;
  tier1?: string;
  tier2?: string;
  tier1Name?: string; // dynamic group name, e.g. "Capacity"
  tier2Name?: string; // dynamic group name, e.g. "Color"
  price: number;
  stock: number;
  imageUrl?: string;
  // Legacy format support
  colors?: string[];
  sizes?: string[];
}

export interface ProductDataType {
  id: number;
  productName: string;
  imageUrl: string;
  oldPrice: number;
  price: number;
  state: string;
  description?: string;
  quantity: number;
  rating?: {
    rate: number;
    count: number;
  };
  attributes?: Record<string, string | number | boolean>;
  variants?: ProductVariant[];
  productType?: string;
  type?: string;
  color?: string[];
  size?: string[];
}

interface ProductDetailProps {
  product: ProductDataType | null;
}

// Helper Functions
const getUniqueTier1Options = (variants: ProductVariant[]): string[] => {
  const uniqueValues = new Set<string>();
  variants.forEach((v) => {
    // ✅ NEW: Handle new format (tier1)
    if (v.tier1) {
      uniqueValues.add(v.tier1);
    }
    // ✅ NEW: Handle old format (colors array)
    else if (v.colors && Array.isArray(v.colors)) {
      v.colors.forEach((color) => uniqueValues.add(color));
    }
  });
  return Array.from(uniqueValues);
};

const getUniqueTier2Options = (variants: ProductVariant[]): string[] => {
  const uniqueValues = new Set<string>();
  variants.forEach((v) => {
    // ✅ NEW: Handle new format (tier2)
    if (v.tier2) {
      uniqueValues.add(v.tier2);
    }
    // ✅ NEW: Handle old format (sizes array)
    else if (v.sizes && Array.isArray(v.sizes)) {
      v.sizes.forEach((size) => uniqueValues.add(size));
    }
  });
  return Array.from(uniqueValues);
};

const findMatchingVariant = (
  variants: ProductVariant[],
  tier1: string,
  tier2: string | null
): ProductVariant | undefined => {
  return variants.find((v) => {
    // ✅ NEW FORMAT: Has tier1/tier2
    if (v.tier1) {
      if (tier2) {
        return v.tier1 === tier1 && v.tier2 === tier2;
      } else {
        return v.tier1 === tier1 && !v.tier2;
      }
    }
    // ✅ OLD FORMAT: Has colors/sizes array
    // For old format, there's typically 1 variant with all colors
    // So if user selects any color from the array, return this variant
    else if (v.colors && Array.isArray(v.colors)) {
      const colorMatch = v.colors.includes(tier1);
      if (tier2 && v.sizes && Array.isArray(v.sizes)) {
        return colorMatch && v.sizes.includes(tier2);
      }
      return colorMatch;
    }
    return false;
  });
};

const isVariantAvailable = (
  variants: ProductVariant[],
  tier1: string,
  tier2: string | null
): boolean => {
  const variant = findMatchingVariant(variants, tier1, tier2);
  return variant ? variant.stock > 0 : false;
};

// Main Component
function ProductDetailModern({ product }: ProductDetailProps) {
  // Gallery State
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const images = [product?.imageUrl || ""];

  // Variant State
  const [selectedTier1, setSelectedTier1] = useState<string>("");
  const [selectedTier2, setSelectedTier2] = useState<string>("");
  const [currentPrice, setCurrentPrice] = useState<number>(0);
  const [currentStock, setCurrentStock] = useState<number>(0);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    null
  );

  // UI State
  const [quantity, setQuantity] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<
    "description" | "specs" | "reviews"
  >("description");
  const [showNotification, setShowNotification] = useState<boolean>(false);
  const [notificationCartItem, setNotificationCartItem] =
    useState<CartItem | null>(null);

  const formatPrice = (price: number): string => {
    return price.toLocaleString("vi-VN");
  };

  const hasVariants = product?.variants && product.variants.length > 0;
  const hasAttributes =
    product?.attributes && Object.keys(product.attributes).length > 0;
  const tier1Options =
    hasVariants && product?.variants
      ? getUniqueTier1Options(product.variants)
      : [];
  const tier2Options =
    hasVariants && product?.variants
      ? getUniqueTier2Options(product.variants)
      : [];
  const hasTier2 = tier2Options.length > 0;

  // Dynamic labels extracted from stored variant data (fallback to hardcoded text)
  const tier1Label =
    product?.variants?.[0]?.tier1Name ||
    (hasTier2 ? "Màu sắc" : "Phân loại");
  const tier2Label = product?.variants?.[0]?.tier2Name || "Kích thước";

  // Update price & stock when variant changes
  useEffect(() => {
    if (!product) return;

    if (hasVariants && selectedTier1) {
      const variant = findMatchingVariant(
        product.variants!,
        selectedTier1,
        hasTier2 ? selectedTier2 : null
      );

      if (variant) {
        // ✅ FIX: Use variant.price or fallback to product.price
        setCurrentPrice(variant.price || product.price || 0);
        setCurrentStock(variant.stock || 0);
        setSelectedVariant(variant);
      } else {
        setCurrentPrice(product.price || 0);
        setCurrentStock(0);
        setSelectedVariant(null);
      }
    } else {
      // ✅ FIX: For simple products or no variant selected
      // If product has variants but no selection, use first variant price
      if (hasVariants && product.variants && product.variants.length > 0) {
        const firstVariant = product.variants[0];
        setCurrentPrice(firstVariant.price || product.price || 0);
        setCurrentStock(product.quantity || 0);
      } else {
        setCurrentPrice(product.price || 0);
        setCurrentStock(product.quantity || 0);
      }
      setSelectedVariant(null);
    }
  }, [selectedTier1, selectedTier2, product, hasVariants, hasTier2]);

  // Reset quantity when variant changes
  useEffect(() => {
    setQuantity(1);
  }, [selectedTier1, selectedTier2]);

  if (!product) {
    return null;
  }

  // Calculate price range for variants
  const getPriceRange = () => {
    if (!hasVariants || !product.variants) {
      return { min: product.price || 0, max: product.price || 0 };
    }

    // ✅ FIX: Filter out undefined/0 prices (old format variants)
    const prices = product.variants
      .map((v) => v.price)
      .filter((p) => p && p > 0);

    if (prices.length === 0) {
      // Old format: No variant prices, use product.price
      return { min: product.price || 0, max: product.price || 0 };
    }

    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
    };
  };

  const priceRange = getPriceRange();
  const showPriceRange =
    hasVariants && !selectedVariant && priceRange.min !== priceRange.max;

  // Handlers
  const handleQuantityChange = (type: "increase" | "decrease") => {
    const maxStock = hasVariants ? currentStock : product.quantity;

    if (type === "increase" && quantity < maxStock) {
      setQuantity(quantity + 1);
    } else if (type === "decrease" && quantity > 1) {
      setQuantity(quantity - 1);
    }
  };

  const handleAddToCart = async () => {
    const token = localStorage.getItem("auth_token");

    if (!token) {
      const shouldLogin = window.confirm(
        "Bạn cần đăng nhập để thêm sản phẩm vào giỏ hàng.\n\nBấm OK để chuyển đến trang đăng nhập."
      );

      if (shouldLogin) {
        const currentPath = window.location.pathname;
        localStorage.setItem("redirect_after_login", currentPath);
        const pathParts = currentPath.split("/");
        const shopIndex = pathParts.indexOf("shop");
        const shopSlug =
          shopIndex >= 0 && pathParts[shopIndex + 1]
            ? pathParts[shopIndex + 1]
            : localStorage.getItem("last_visited_shop_slug") || "";

        if (shopSlug) {
          window.location.href = `/shop/${shopSlug}/auth`;
        } else {
          window.location.href = "/auth/login";
        }
      }
      return;
    }

    // Validation for variants
    if (hasVariants) {
      if (!selectedTier1) {
        alert("Vui lòng chọn phân loại sản phẩm!");
        return;
      }
      if (hasTier2 && !selectedTier2) {
        alert("Vui lòng chọn đầy đủ phân loại sản phẩm!");
        return;
      }
      if (!selectedVariant || selectedVariant.stock === 0) {
        alert("Phân loại này hiện đã hết hàng!");
        return;
      }
    }

    const availableStock = hasVariants ? currentStock : product.quantity;
    if (
      availableStock === 0 ||
      product.state === "sold" ||
      product.state === "contact"
    ) {
      return;
    }

    const finalPrice = hasVariants ? currentPrice : product.price;

    // 🔥 NEW: Prepare variant options for cart
    const selectedColor = hasVariants ? selectedTier1 : null;
    const selectedSize = hasVariants && hasTier2 ? selectedTier2 : null;

    const cartItem: CartItem = {
      id: product.id,
      productName: product.productName,
      productType: product.productType || "",
      imageUrl: product.imageUrl,
      price: finalPrice,
      oldPrice: product.oldPrice,
      size: product.size || [],
      color: product.color || [],
      selectedColor: selectedColor || "",
      selectedSize: selectedSize || "",
      quantity: quantity,
      totalQuantityLeft: availableStock,
      state: product.state,
      isChecked: true,
    };

    try {
      // 🔥 UPDATED: Pass variant selections to API
      await cartApi.addToCart({
        productId: product.id,
        quantity: quantity,
        selectedColor: selectedColor,
        selectedSize: selectedSize,
      });

      // Update cart display
      const cartCountElements = document.querySelectorAll(
        ".header__right-cart-count"
      );
      const count = getCartItemCount();
      cartCountElements.forEach((element) => {
        if (element) {
          element.textContent = count.toString();
        }
      });
      window.dispatchEvent(new CustomEvent("cartUpdated"));

      setNotificationCartItem(cartItem);
      setShowNotification(true);
    } catch (error) {
      console.error("❌ Error adding to cart:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Lỗi không xác định";
      alert(`Không thể thêm sản phẩm vào giỏ hàng.\n\nLỗi: ${errorMessage}`);
    }
  };

  const canAddToCart = () => {
    const availableStock = hasVariants ? currentStock : product.quantity;

    if (hasVariants) {
      if (!selectedTier1) return false;
      if (hasTier2 && !selectedTier2) return false;
    }

    return (
      availableStock > 0 &&
      product.state !== "sold" &&
      product.state !== "contact"
    );
  };

  const handleCloseNotification = () => {
    setShowNotification(false);
    setNotificationCartItem(null);
  };

  // Render Star Rating
  const renderStars = () => {
    const rating = product.rating?.rate || 5;
    return (
      <div className="rating-stars">
        {[1, 2, 3, 4, 5].map((star) => (
          <span key={star} className={star <= rating ? "star filled" : "star"}>
            ★
          </span>
        ))}
      </div>
    );
  };

  return (
    <>
      <div className="product-detail-modern">
        {/* Main Container */}
        <div className="product-detail-container">
          {/* LEFT COLUMN: Image Gallery */}
          <div className="product-gallery">
            <div className="main-image-wrapper">
              <img
                src={images[selectedImageIndex]}
                alt={product.productName}
                className="main-image"
              />
            </div>

            {/* Thumbnail Navigation */}
            {images.length > 1 && (
              <div className="thumbnail-gallery">
                {images.map((img, index) => (
                  <div
                    key={index}
                    className={`thumbnail ${
                      index === selectedImageIndex ? "active" : ""
                    }`}
                    onClick={() => setSelectedImageIndex(index)}
                  >
                    <img
                      src={img}
                      alt={`${product.productName} ${index + 1}`}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Product Info (Buy Box) */}
          <div className="product-info-box">
            {/* Title */}
            <h1 className="product-title">{product.productName}</h1>

            {/* Rating & Sold Count */}
            <div className="product-meta">
              {renderStars()}
              <span className="rating-count">
                {product.rating?.count || 0} đánh giá
              </span>
              <span className="divider">|</span>
              <span className="sold-count">1.2k Đã bán</span>
            </div>

            {/* Price Section */}
            <div className="price-section">
              {showPriceRange ? (
                <div className="price-range">
                  <span className="currency">₫</span>
                  <span className="price-value">
                    {formatPrice(priceRange.min)} -{" "}
                    {formatPrice(priceRange.max)}
                  </span>
                </div>
              ) : (
                <>
                  {product.oldPrice > currentPrice && (
                    <span className="old-price">
                      ₫{formatPrice(product.oldPrice)}
                    </span>
                  )}
                  <div className="current-price">
                    <span className="currency">₫</span>
                    <span className="price-value">
                      {formatPrice(currentPrice || product.price)}
                    </span>
                  </div>
                  {product.oldPrice > currentPrice && (
                    <span className="discount-badge">
                      {Math.round(
                        ((product.oldPrice - currentPrice) / product.oldPrice) *
                          100
                      )}
                      % OFF
                    </span>
                  )}
                </>
              )}
            </div>

            {/* Variant Selectors */}
            {hasVariants && (
              <>
                {/* Tier 1 */}
                <div className="variant-section">
                  <label className="variant-label">{tier1Label}</label>
                  <div className="variant-options">
                    {tier1Options.map((option) => {
                      const isAvailable = hasTier2
                        ? tier2Options.some((t2) =>
                            isVariantAvailable(product.variants!, option, t2)
                          )
                        : isVariantAvailable(product.variants!, option, null);

                      return (
                        <button
                          key={option}
                          className={`variant-btn ${
                            selectedTier1 === option ? "selected" : ""
                          } ${!isAvailable ? "disabled" : ""}`}
                          onClick={() => {
                            if (isAvailable) {
                              setSelectedTier1(option);
                              if (!hasTier2) setSelectedTier2("");
                            }
                          }}
                          disabled={!isAvailable}
                        >
                          {option}
                          {selectedTier1 === option && (
                            <span className="check-mark">✓</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Tier 2 (Size) */}
                {hasTier2 && selectedTier1 && (
                  <div className="variant-section">
                    <label className="variant-label">{tier2Label}</label>
                    <div className="variant-options">
                      {tier2Options.map((option) => {
                        const isAvailable = isVariantAvailable(
                          product.variants!,
                          selectedTier1,
                          option
                        );

                        return (
                          <button
                            key={option}
                            className={`variant-btn ${
                              selectedTier2 === option ? "selected" : ""
                            } ${!isAvailable ? "disabled" : ""}`}
                            onClick={() => {
                              if (isAvailable) {
                                setSelectedTier2(option);
                              }
                            }}
                            disabled={!isAvailable}
                          >
                            {option}
                            {selectedTier2 === option && (
                              <span className="check-mark">✓</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Quantity & Stock */}
            <div className="quantity-section">
              <label className="quantity-label">Số lượng</label>
              <div className="quantity-controls">
                <button
                  className="qty-btn"
                  onClick={() => handleQuantityChange("decrease")}
                  disabled={quantity <= 1}
                  aria-label="Giảm số lượng"
                  title="Giảm số lượng"
                >
                  <MinusIcon />
                </button>
                <input
                  type="text"
                  className="qty-input"
                  value={quantity}
                  readOnly
                  aria-label="Số lượng sản phẩm"
                  title="Số lượng"
                />
                <button
                  className="qty-btn"
                  onClick={() => handleQuantityChange("increase")}
                  disabled={
                    quantity >= (hasVariants ? currentStock : product.quantity)
                  }
                  aria-label="Tăng số lượng"
                  title="Tăng số lượng"
                >
                  <PlusIcon />
                </button>
              </div>
              <span className="stock-label">
                {hasVariants
                  ? selectedVariant
                    ? `${selectedVariant.stock} sản phẩm có sẵn`
                    : "Chọn phân loại để xem số lượng"
                  : `${product.quantity} sản phẩm có sẵn`}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="action-buttons">
              <button
                className={`btn-add-cart ${!canAddToCart() ? "disabled" : ""}`}
                onClick={canAddToCart() ? handleAddToCart : undefined}
                disabled={!canAddToCart()}
              >
                <svg
                  className="btn-icon"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
                Thêm vào giỏ hàng
              </button>
              <button
                className={`btn-buy-now ${!canAddToCart() ? "disabled" : ""}`}
                onClick={canAddToCart() ? handleAddToCart : undefined}
                disabled={!canAddToCart()}
              >
                Mua ngay
              </button>
            </div>

            {/* Trust Badges */}
            <div className="trust-badges">
              <div className="badge-item">
                <span className="badge-icon">🚚</span>
                <span className="badge-text">Miễn phí vận chuyển</span>
              </div>
              <div className="badge-item">
                <span className="badge-icon">↩️</span>
                <span className="badge-text">Đổi trả trong 7 ngày</span>
              </div>
              <div className="badge-item">
                <span className="badge-icon">✓</span>
                <span className="badge-text">Hàng chính hãng 100%</span>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM SECTION: Tabs */}
        <div className="product-details-tabs">
          <div className="tabs-header">
            <button
              className={`tab-btn ${
                activeTab === "description" ? "active" : ""
              }`}
              onClick={() => setActiveTab("description")}
            >
              Mô tả sản phẩm
            </button>
            {hasAttributes && (
              <button
                className={`tab-btn ${activeTab === "specs" ? "active" : ""}`}
                onClick={() => setActiveTab("specs")}
              >
                Thông số kỹ thuật
              </button>
            )}
            <button
              className={`tab-btn ${activeTab === "reviews" ? "active" : ""}`}
              onClick={() => setActiveTab("reviews")}
            >
              Đánh giá ({product.rating?.count || 0})
            </button>
          </div>

          <div className="tabs-content">
            {activeTab === "description" && (
              <div className="tab-panel">
                <div className="description-content">
                  {product.description || "Chưa có mô tả cho sản phẩm này."}
                </div>
              </div>
            )}

            {activeTab === "specs" && hasAttributes && (
              <div className="tab-panel">
                <table className="specs-table">
                  <tbody>
                    {Object.entries(product.attributes!).map(
                      ([key, value], index) => (
                        <tr
                          key={key}
                          className={index % 2 === 0 ? "even" : "odd"}
                        >
                          <td className="spec-key">{key}</td>
                          <td className="spec-value">{String(value)}</td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === "reviews" && (
              <div className="tab-panel">
                <div className="reviews-placeholder">
                  <p>Chưa có đánh giá nào cho sản phẩm này.</p>
                  <button className="btn-write-review">
                    Viết đánh giá đầu tiên
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Notification */}
      {showNotification && notificationCartItem && (
        <Notification
          cartItem={notificationCartItem}
          onClose={handleCloseNotification}
        />
      )}

      {/* Sticky Mobile Add to Cart Bar */}
      <div className="mobile-sticky-bar">
        {/* <div className="mobile-price">
          ₫{formatPrice(currentPrice || product.price)}
        </div>
        <button
          className="mobile-add-cart"
          onClick={canAddToCart() ? handleAddToCart : undefined}
          disabled={!canAddToCart()}
        >
          Thêm vào giỏ
        </button> */}
      </div>
    </>
  );
}

export default ProductDetailModern;
