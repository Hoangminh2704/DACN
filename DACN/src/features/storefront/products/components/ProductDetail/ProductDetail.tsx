import { useState, useEffect } from "react";
import "./ProductDetail.scss";
import { Rate, MinusIcon, PlusIcon } from "@assets/svg/svg";
import { getCartItemCount, type CartItem } from "@shared/utils/cartUtils";
import * as cartApi from "../../../../../services/cartApi";
import Notification from "@shared/components/ui/Notification/Notification";

// 🔥 NEW: Hybrid Schema Type with Dynamic Attributes & Variants
export interface ProductVariant {
  id?: string;
  sku: string;
  tier1?: string; // First option (e.g., "Red", "Blue")
  tier2?: string; // Second option (e.g., "S", "M", "L")
  price: number;
  stock: number;
  imageUrl?: string;
}

export interface ProductDataType {
  id: number;
  productType: string;
  productName: string;
  imageUrl: string;
  oldPrice: number;
  price: number; // Base price (fallback if no variants)
  state: string;
  discount?: string;
  order: number;
  type: string;
  description?: string;
  brand: string;
  size: string[]; // LEGACY: old size field (keep for backward compatibility)
  color: string[]; // LEGACY: old color field
  quantity: number; // Total stock (fallback if no variants)
  rating: {
    rate: number;
    count: number;
  };
  // 🔥 NEW: Dynamic Data (Hybrid Schema)
  attributes?: Record<string, string | number | boolean>; // Technical specs
  variants?: ProductVariant[]; // Shopee-style variants
}

interface ProductDetailProps {
  product: ProductDataType | null;
}

// 🔥 HELPER: Extract unique values for Tier 1 (e.g., Colors)
const getUniqueTier1Options = (variants: ProductVariant[]): string[] => {
  const uniqueValues = new Set<string>();
  variants.forEach((v) => {
    if (v.tier1) uniqueValues.add(v.tier1);
  });
  return Array.from(uniqueValues);
};

// 🔥 HELPER: Extract unique values for Tier 2 (e.g., Sizes)
const getUniqueTier2Options = (variants: ProductVariant[]): string[] => {
  const uniqueValues = new Set<string>();
  variants.forEach((v) => {
    if (v.tier2) uniqueValues.add(v.tier2);
  });
  return Array.from(uniqueValues);
};

// 🔥 HELPER: Find matching variant based on selected options
const findMatchingVariant = (
  variants: ProductVariant[],
  tier1: string,
  tier2: string | null
): ProductVariant | undefined => {
  return variants.find((v) => {
    if (tier2) {
      // Both tiers must match
      return v.tier1 === tier1 && v.tier2 === tier2;
    } else {
      // Only tier1 must match (single-tier variants)
      return v.tier1 === tier1 && !v.tier2;
    }
  });
};

// 🔥 HELPER: Check if a combination is available (has stock)
const isVariantAvailable = (
  variants: ProductVariant[],
  tier1: string,
  tier2: string | null
): boolean => {
  const variant = findMatchingVariant(variants, tier1, tier2);
  return variant ? variant.stock > 0 : false;
};

function ProductDetail({ product }: ProductDetailProps) {
  // 🔥 NEW: Variant selection state (for dynamic products)
  const [selectedTier1, setSelectedTier1] = useState<string>("");
  const [selectedTier2, setSelectedTier2] = useState<string>("");
  const [currentPrice, setCurrentPrice] = useState<number>(0);
  const [currentStock, setCurrentStock] = useState<number>(0);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
    null
  );

  // LEGACY: Old size/color state (for backward compatibility)
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("");

  const [quantity, setQuantity] = useState<number>(1);
  const [showNotification, setShowNotification] = useState<boolean>(false);
  const [notificationCartItem, setNotificationCartItem] =
    useState<CartItem | null>(null);

  const formatPrice = (price: number): string => {
    return price.toLocaleString("vi-VN");
  };

  // 🔥 NEW: Update price & stock when variant selection changes
  useEffect(() => {
    if (!product) return;

    const hasVariants = product.variants && product.variants.length > 0;

    if (hasVariants && selectedTier1) {
      const tier2Options = getUniqueTier2Options(product.variants!);
      const hasTier2 = tier2Options.length > 0;

      const variant = findMatchingVariant(
        product.variants!,
        selectedTier1,
        hasTier2 ? selectedTier2 : null
      );

      if (variant) {
        setCurrentPrice(variant.price);
        setCurrentStock(variant.stock);
        setSelectedVariant(variant);
        console.log("✅ Selected variant:", variant);
      } else {
        // Combination doesn't exist
        setCurrentPrice(product.price);
        setCurrentStock(0);
        setSelectedVariant(null);
        console.log(
          "⚠️ No matching variant for:",
          selectedTier1,
          selectedTier2
        );
      }
    } else {
      // No variants or no selection - use base product data
      setCurrentPrice(product.price);
      setCurrentStock(product.quantity);
      setSelectedVariant(null);
    }
  }, [selectedTier1, selectedTier2, product]);

  // Reset quantity when variant changes
  useEffect(() => {
    setQuantity(1);
  }, [selectedTier1, selectedTier2]);

  if (!product) {
    return null;
  }

  // 🔥 NEW: Check if product uses new Variant System
  const hasVariants = product.variants && product.variants.length > 0;
  const hasAttributes =
    product.attributes && Object.keys(product.attributes).length > 0;

  // 🔥 DEBUG: Log product data structure
  console.log("🎨 ProductDetail Component Render:");
  console.log("  - product.attributes:", product.attributes);
  console.log("  - product.variants:", product.variants);
  console.log("  - hasAttributes:", hasAttributes);
  console.log("  - hasVariants:", hasVariants);

  // Extract unique options from variants
  const tier1Options = hasVariants
    ? getUniqueTier1Options(product.variants!)
    : [];
  const tier2Options = hasVariants
    ? getUniqueTier2Options(product.variants!)
    : [];
  const hasTier2 = tier2Options.length > 0;

  const handleQuantityChange = (type: "increase" | "decrease") => {
    // 🔥 NEW: Use currentStock (from selected variant) instead of product.quantity
    const maxStock = hasVariants ? currentStock : product.quantity;

    if (type === "increase" && quantity < maxStock) {
      setQuantity(quantity + 1);
    } else if (type === "decrease" && quantity > 1) {
      setQuantity(quantity - 1);
    }
  };

  const handleQuantityCount = () => {
    if (product.state === "sold") {
      return 0;
    }
    if (product.state === "contact") {
      return 0;
    }
    return quantity;
  };

  const updateCartDisplay = (): void => {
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
  };

  const handleAddToCart = async () => {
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
        // URL format: /shop/{slug}/product/{id} or /shop/{slug}/...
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

    // 🔥 NEW: Validation for products with variants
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

    // Check stock availability
    const availableStock = hasVariants ? currentStock : product.quantity;
    if (
      !product ||
      availableStock === 0 ||
      product.state === "sold" ||
      product.state === "contact"
    ) {
      return;
    }

    // 🔥 NEW: Use currentPrice from selected variant
    const finalPrice = hasVariants ? currentPrice : product.price;

    // LEGACY: Backward compatibility for old color/size
    const finalColor =
      selectedColor || (product.color.length > 0 ? product.color[0] : "");
    const finalSize =
      selectedSize || (product.size.length > 0 ? product.size[0] : "");

    const cartItem: CartItem = {
      id: product.id,
      productName: product.productName,
      productType: product.productType,
      imageUrl: product.imageUrl,
      price: finalPrice, // 🔥 NEW: Dynamic price from variant
      oldPrice: product.oldPrice,
      size: product.size,
      color: product.color,
      selectedColor: finalColor,
      selectedSize: finalSize,
      quantity: quantity,
      totalQuantityLeft: availableStock, // 🔥 NEW: Use variant stock
      state: product.state,
      isChecked: true,
    };

    try {
      // Logged in: call API
      console.log("📦 Adding to cart via API:", {
        productId: product.id,
        quantity: quantity,
        selectedVariant: selectedVariant, // 🔥 NEW: Log selected variant
        variantSKU: selectedVariant?.sku || null,
        selectedColor: finalColor || null,
        selectedSize: finalSize || null,
      });

      // 🔥 TODO: Backend API needs to accept variantSKU parameter
      const response = await cartApi.addToCart({
        productId: product.id,
        quantity: quantity,
        selectedColor: finalColor || null,
        selectedSize: finalSize || null,
        // variantSKU: selectedVariant?.sku, // Uncomment when backend supports this
      });

      console.log("✅ API Response:", response);

      updateCartDisplay();
      setNotificationCartItem(cartItem);
      setShowNotification(true);
    } catch (error) {
      console.error("❌ Error adding to cart:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Lỗi không xác định";
      alert(`Không thể thêm sản phẩm vào giỏ hàng.\n\nLỗi: ${errorMessage}`);
    }
  };

  const handleBuyNow = () => {
    handleAddToCart();
  };

  const handleCloseNotification = () => {
    setShowNotification(false);
    setNotificationCartItem(null);
  };

  const canAddToCart = () => {
    // 🔥 NEW: Check currentStock for products with variants
    const availableStock = hasVariants ? currentStock : product.quantity;

    // If product has variants, user must select options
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

  return (
    <>
      <div className="productDetail">
        <div className="productDetail__img">
          <div className="productDetail__img-overall">
            <img src={product.imageUrl} alt={product.productName} />
          </div>
          <div className="productDetail__img-thumbnail">
            <div className="productDetail__img-thumbnail-item">
              <img src={product.imageUrl} alt={product.productName} />
            </div>
            <div className="productDetail__img-thumbnail-item">
              <img src={product.imageUrl} alt={product.productName} />
            </div>
            <div className="productDetail__img-thumbnail-item">
              <img src={product.imageUrl} alt={product.productName} />
            </div>
            <div className="productDetail__img-thumbnail-item">
              <img src={product.imageUrl} alt={product.productName} />
            </div>
            <div className="productDetail__img-thumbnail-item">
              <img src={product.imageUrl} alt={product.productName} />
            </div>
          </div>
        </div>
        <div className="productDetail__right">
          <div className="productDetail__info">
            <div className="productDetail__info-overall">
              <div className="productDetail__info-overall-name">
                {product.productName}
              </div>
              <div className="productDetail__info-overall-id">
                <div className="productDetail__info-overall-id-text">
                  Mã sản phẩm:
                </div>
                <div className="productDetail__info-overall-id-value">
                  {product.id}
                </div>
              </div>
              <div className="productDetail__info-overall-star">
                <Rate className="productDetail__info-overall-star-icon" />
                <Rate className="productDetail__info-overall-star-icon" />
                <Rate className="productDetail__info-overall-star-icon" />
                <Rate className="productDetail__info-overall-star-icon" />
                <Rate className="productDetail__info-overall-star-icon" />
              </div>
              {product.oldPrice && product.state !== "contact" && (
                <div className="productDetail__info-overall-oldPrice">
                  {formatPrice(product.oldPrice)}đ
                </div>
              )}
              {/* 🔥 NEW: Display dynamic price from selected variant */}
              {product.state !== "contact" && (
                <div className="productDetail__info-overall-currentPrice">
                  {formatPrice(
                    hasVariants && currentPrice ? currentPrice : product.price
                  )}
                  đ
                </div>
              )}
              {product.state === "contact" && (
                <div className="productDetail__info-overall-contact">
                  Liên hệ
                </div>
              )}
            </div>

            {/* 🔥 NEW SECTION: Technical Specifications (Attributes) */}
            {hasAttributes && (
              <div className="productDetail__info-attributes">
                <div className="productDetail__info-attributes-title">
                  Thông số kỹ thuật
                </div>
                <table className="productDetail__info-attributes-table">
                  <tbody>
                    {Object.entries(product.attributes!).map(([key, value]) => (
                      <tr key={key}>
                        <td className="attribute-key">{key}</td>
                        <td className="attribute-value">{String(value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* 🔥 NEW SECTION: Variant Selector */}
            {hasVariants && (
              <>
                {/* Tier 1 Options (e.g., Color) */}
                <div className="productDetail__info-variants">
                  <div className="productDetail__info-variants-title">
                    {tier2Options.length > 0 ? "Màu sắc / Loại" : "Phân loại"}
                  </div>
                  <div className="productDetail__info-variants-options">
                    {tier1Options.map((option) => {
                      const isAvailable = hasTier2
                        ? tier2Options.some((t2) =>
                            isVariantAvailable(product.variants!, option, t2)
                          )
                        : isVariantAvailable(product.variants!, option, null);

                      return (
                        <button
                          key={option}
                          className={`variant-option ${
                            selectedTier1 === option ? "active" : ""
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
                          {!isAvailable && (
                            <span className="out-of-stock-badge">Hết hàng</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Tier 2 Options (e.g., Size) - Only show if tier1 is selected */}
                {hasTier2 && selectedTier1 && (
                  <div className="productDetail__info-variants">
                    <div className="productDetail__info-variants-title">
                      Kích thước
                    </div>
                    <div className="productDetail__info-variants-options">
                      {tier2Options.map((option) => {
                        const isAvailable = isVariantAvailable(
                          product.variants!,
                          selectedTier1,
                          option
                        );

                        return (
                          <button
                            key={option}
                            className={`variant-option ${
                              selectedTier2 === option ? "active" : ""
                            } ${!isAvailable ? "disabled" : ""}`}
                            onClick={() => {
                              if (isAvailable) {
                                setSelectedTier2(option);
                              }
                            }}
                            disabled={!isAvailable}
                          >
                            {option}
                            {!isAvailable && (
                              <span className="out-of-stock-badge">
                                Hết hàng
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Selected Variant Info */}
                {selectedVariant && (
                  <div className="productDetail__info-variants-selected">
                    <span className="variant-sku">
                      SKU: {selectedVariant.sku}
                    </span>
                    <span className="variant-stock">
                      Còn {selectedVariant.stock} sản phẩm
                    </span>
                  </div>
                )}
              </>
            )}

            <div className="productDetail__info-description">
              <div className="productDetail__info-description-title">
                <div className="productDetail__info-description-title-text">
                  Mô tả
                </div>
                <ul className="productDetail__info-description-list">
                  <li className="productDetail__info-description-list-item">
                    Điều khiển và cấu hình khóa bằng App Lumi Life.
                  </li>
                  <li className="productDetail__info-description-list-item">
                    Tra cứu lịch sử đóng/mở khóa, kiểm soát người ra vào. Có
                    cảnh báo trạng thái khóa lên App Lumi Life
                  </li>
                  <li className="productDetail__info-description-list-item">
                    Mở khóa bằng vân tay.
                  </li>
                  <li className="productDetail__info-description-list-item">
                    Mở khóa bằng mã số (Hỗ trợ tính năng mã số ảo để tăng bảo
                    mật)
                  </li>
                  <li className="productDetail__info-description-list-item">
                    Mở khóa bằng thẻ từ.
                  </li>
                </ul>
              </div>
              <div className="productDetail__info-description-line"></div>
              <div className="productDetail__info-description-countText">
                Số lượng
              </div>
            </div>
            <div className="productDetail__info-counting">
              <div className="productDetail__info-counting-input">
                <div
                  className="productDetail__info-counting-input-minus"
                  onClick={() => handleQuantityChange("decrease")}
                >
                  <MinusIcon className="productDetail__info-counting-input-icon" />
                </div>
                <div className="productDetail__info-counting-input-content">
                  {handleQuantityCount()}
                </div>
                <div
                  className="productDetail__info-counting-input-plus"
                  onClick={() => handleQuantityChange("increase")}
                >
                  <PlusIcon className="productDetail__info-counting-input-icon" />
                </div>
              </div>
              <div className="productDetail__info-counting-quantity">
                {product.state !== "contact" && !hasVariants
                  ? `Còn ${product.quantity} sản phẩm`
                  : ""}
                {/* 🔥 NEW: Don't show total stock for variant products, show it per-variant instead */}
              </div>
            </div>
            {/* 🔥 NEW: Check currentStock for variant products */}
            {((hasVariants ? currentStock === 0 : product.quantity === 0) ||
              product.state === "sold") && (
              <div className="productDetail__info-sold">Hết hàng</div>
            )}

            {/* 🔥 LEGACY: Old color/size selector (only show if NO variants) */}
            {!hasVariants &&
              product.color &&
              product.color.length > 0 &&
              product.quantity > 0 &&
              product.state !== "contact" && (
                <div className="productDetail__info-color">
                  <div className="productDetail__info-color-text">Màu sắc</div>
                  <div className="productDetail__info-color-select">
                    {product.color.map((color, index) => (
                      <div
                        key={index}
                        className={`productDetail__info-color-select-item ${
                          selectedColor === color ? "active" : ""
                        }`}
                        onClick={() => setSelectedColor(color)}
                        title={color}
                        style={{ backgroundColor: color }}
                      ></div>
                    ))}
                  </div>
                </div>
              )}
            {!hasVariants &&
              product.size &&
              product.size.length > 0 &&
              product.quantity > 0 &&
              product.state !== "contact" && (
                <div className="productDetail__info-size">
                  <div className="productDetail__info-size-text">
                    Kích thước
                  </div>
                  <div className="productDetail__info-size-select">
                    {product.size.map((size, index) => (
                      <div
                        key={index}
                        className={`productDetail__info-size-select-item ${
                          selectedSize === size ? "active" : ""
                        }`}
                        onClick={() => setSelectedSize(size)}
                      >
                        {size}
                      </div>
                    ))}
                  </div>
                </div>
              )}
          </div>
          <div className="productDetail__button">
            <div
              className={`productDetail__button-addToCart ${
                !canAddToCart() ? "disabled" : ""
              }`}
              onClick={canAddToCart() ? handleAddToCart : undefined}
            >
              Thêm vào giỏ hàng
            </div>
            <div
              className={`productDetail__button-buyNow ${
                !canAddToCart() ? "disabled" : ""
              }`}
              onClick={canAddToCart() ? handleBuyNow : undefined}
            >
              Mua ngay
            </div>
          </div>
        </div>
      </div>

      {showNotification && notificationCartItem && (
        <Notification
          cartItem={notificationCartItem}
          onClose={handleCloseNotification}
        />
      )}
    </>
  );
}

export default ProductDetail;
