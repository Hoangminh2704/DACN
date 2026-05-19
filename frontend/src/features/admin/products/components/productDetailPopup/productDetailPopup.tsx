import React from "react";
import "./productDetailPopup.scss";
import type { ProductType } from "@shared/types/product";

interface ProductDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: ProductType | null;
  onEdit?: (product: ProductType) => void;
}

const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  isOpen,
  onClose,
  product,
  onEdit,
}) => {
  if (!isOpen || !product) return null;

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  return (
    <div className="detail-modal-overlay" onClick={onClose}>
      <div
        className="detail-modal-container"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="detail-grid">
          {/* --- LEFT COLUMN: IMAGES --- */}
          <div className="image-section">
            <div className="main-image-wrapper">
              <img
                src={product.imageUrl || "https://via.placeholder.com/400"}
                alt={product.productName}
                className="main-image"
              />
            </div>

            {/* Gallery Thumbnails (Demo tĩnh, có thể update logic sau) */}
            <div className="thumbnail-grid">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className={`thumbnail-item ${item === 1 ? "active" : ""}`}
                >
                  <img
                    src={product.imageUrl || "https://via.placeholder.com/100"}
                    alt="Thumbnail"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* --- RIGHT COLUMN: INFO --- */}
          <div className="info-section">
            {/* Header */}
            <div className="info-header">
              <div>
                <h1 className="product-title">{product.productName}</h1>
                <p className="product-sku">SKU: ID-{product.id}</p>
              </div>
              <div className="status-badge-wrapper">
                <span
                  className={`status-badge ${
                    product.state === "In Stock" ? "green" : "red"
                  }`}
                >
                  {product.state}
                </span>
              </div>
            </div>

            {/* Price */}
            <div className="price-row">
              <p className="current-price">{formatCurrency(product.price)}</p>
              {product.oldPrice > product.price && (
                <>
                  <p className="old-price">
                    {formatCurrency(product.oldPrice)}
                  </p>
                  <span className="discount-tag">
                    {Math.round(
                      ((product.oldPrice - product.price) / product.oldPrice) *
                        100,
                    )}
                    % OFF
                  </span>
                </>
              )}
            </div>

            {/* Basic Details Grid */}
            <div className="details-grid-box">
              <div className="detail-item">
                <div className="icon-circle purple">
                  <span className="material-icons-outlined">category</span>
                </div>
                <div>
                  <p className="label">Category</p>
                  <p className="value">
                    {product.category || product.productType || "N/A"}
                  </p>
                </div>
              </div>

              <div className="detail-item">
                <div className="icon-circle blue">
                  <span className="material-icons-outlined">inventory_2</span>
                </div>
                <div>
                  <p className="label">Stock Quantity</p>
                  <p className="value">{product.quantity} Units</p>
                </div>
              </div>

              <div className="detail-item">
                <div className="icon-circle teal">
                  <span className="material-icons-outlined">tag</span>
                </div>
                <div>
                  <p className="label">SKU</p>
                  <p className="value">{product.sku || `ID-${product.id}`}</p>
                </div>
              </div>
            </div>

            {/* Product Attributes (Dynamic Specifications) */}
            {product.attributes &&
              Object.keys(product.attributes).length > 0 && (
                <div className="attributes-section">
                  <h3>Product Specifications</h3>
                  <div className="attributes-grid">
                    {Object.entries(product.attributes).map(([key, value]) => (
                      <div key={key} className="attribute-item">
                        <span className="attr-label">{key}:</span>
                        <span className="attr-value">{String(value)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* Product Variants */}
            {product.variants && product.variants.length > 0 && (
              <div className="variants-section">
                <h3>Product Variants</h3>
                <div className="variants-table-wrapper">
                  <table className="variants-table">
                    <thead>
                      <tr>
                        <th>SKU</th>
                        {product.variants.some((v) => v.tier1) && (
                          <th>Tier 1</th>
                        )}
                        {product.variants.some((v) => v.tier2) && (
                          <th>Tier 2</th>
                        )}
                        <th>Price</th>
                        <th>Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {product.variants.map((variant, index) => (
                        <tr key={variant.id || index}>
                          <td className="sku-cell">{variant.sku}</td>
                          {product.variants &&
                            product.variants.some((v) => v.tier1) && (
                              <td>{variant.tier1 || "-"}</td>
                            )}
                          {product.variants &&
                            product.variants.some((v) => v.tier2) && (
                              <td>{variant.tier2 || "-"}</td>
                            )}
                          <td className="price-cell">
                            {formatCurrency(variant.price)}
                          </td>
                          <td className="stock-cell">{variant.stock}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Description */}
            <div className="description-section">
              <h3>Product Description</h3>
              <p>
                {product.description ||
                  "No description available for this product."}
              </p>
            </div>

            {/* Footer Buttons */}
            <div className="modal-footer-actions">
              <button className="btn-close" onClick={onClose}>
                Close
              </button>
              <button
                className="btn-edit"
                onClick={() => onEdit && onEdit(product)}
              >
                <span className="material-icons-outlined">edit</span>
                Edit Product
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailModal;
