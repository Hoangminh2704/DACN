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
              <p className="current-price">${product.price}</p>
              {product.oldPrice > product.price && (
                <>
                  <p className="old-price">${product.oldPrice}</p>
                  <span className="discount-tag">
                    {Math.round(
                      ((product.oldPrice - product.price) / product.oldPrice) *
                        100
                    )}
                    % OFF
                  </span>
                </>
              )}
            </div>

            {/* Details Grid */}
            <div className="details-grid-box">
              <div className="detail-item">
                <div className="icon-circle teal">
                  <span className="material-icons-outlined">store</span>
                </div>
                <div>
                  <p className="label">Brand</p>
                  <p className="value">{product.brand}</p>
                </div>
              </div>

              <div className="detail-item">
                <div className="icon-circle purple">
                  <span className="material-icons-outlined">category</span>
                </div>
                <div>
                  <p className="label">Category</p>
                  <p className="value">{product.productType}</p>
                </div>
              </div>

              <div className="detail-item">
                <div className="icon-circle blue">
                  <span className="material-icons-outlined">inventory_2</span>
                </div>
                <div>
                  <p className="label">Quantity</p>
                  <p className="value">{product.quantity} Units</p>
                </div>
              </div>

              <div className="detail-item">
                <div className="icon-circle orange">
                  <span className="material-icons-outlined">percent</span>
                </div>
                <div>
                  <p className="label">Discount</p>
                  <p className="value">
                    {product.discount ? `${product.discount}%` : "None"}
                  </p>
                </div>
              </div>
            </div>

            {/* Colors */}
            <div className="colors-section">
              <h3>Available Colors</h3>
              <div className="color-list">
                {product.color.map((color: string, index: number) => (
                  <div
                    key={index}
                    className="color-dot"
                    style={{ backgroundColor: color }}
                    title={color}
                  ></div>
                ))}
                {/* Fallback nếu không có màu */}
                {product.color.length === 0 && (
                  <span className="no-color">No color options</span>
                )}
              </div>
            </div>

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
