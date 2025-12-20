import React, { useState, useEffect } from "react";
import "./addProductPopup.scss";
import type { ProductType } from "@shared/types/product";
import { useAdmin } from "@shared/contexts/AdminContext";

interface Category {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

interface addProductPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (data: Partial<ProductType>) => void;
}

const AddProductPopup: React.FC<addProductPopupProps> = ({
  isOpen,
  onClose,
  onSave,
}) => {
  const { shop } = useAdmin();

  // State quản lý form data
  const [formData, setFormData] = useState({
    productName: "",
    brand: "",
    productType: "",
    price: "",
    oldPrice: "",
    discount: "",
    quantity: "0",
    description: "",
    stockStatus: "In Stock",
  });

  // State quản lý categories
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);

  // State quản lý màu sắc (dạng text)
  const [colors, setColors] = useState<string[]>([""]);
  // const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");

  // Fetch categories when popup opens
  useEffect(() => {
    if (isOpen && shop?.id) {
      fetchCategories();
    }
  }, [isOpen, shop?.id]);

  const fetchCategories = async () => {
    if (!shop?.id) return;

    setLoadingCategories(true);
    try {
      const response = await fetch(
        `http://localhost:4000/api/stores/${shop.id}/categories?isActive=true`
      );
      if (response.ok) {
        const data = await response.json();
        setCategories(data);
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
    } finally {
      setLoadingCategories(false);
    }
  };

  // Xử lý thay đổi input
  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  // Xử lý thay đổi màu
  const handleColorChange = (index: number, value: string) => {
    const newColors = [...colors];
    newColors[index] = value;
    setColors(newColors);
  };

  // Thêm input màu mới
  const addColorInput = () => {
    setColors([...colors, ""]);
  };

  // Xóa màu
  const removeColor = (index: number) => {
    if (colors.length > 1) {
      setColors(colors.filter((_, i) => i !== index));
    }
  };

  // Xử lý upload ảnh
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Xử lý stock status
  const handleStockStatusChange = (status: string) => {
    setFormData((prev) => ({ ...prev, stockStatus: status }));
  };

  // Xử lý lưu
  const handleSave = () => {
    // Validate
    if (!formData.productName || !formData.price) {
      alert("Please fill in required fields!");
      return;
    }

    const productData: Partial<ProductType> = {
      productName: formData.productName,
      name: formData.productName,
      brand: formData.brand,
      productType: formData.productType,
      category: formData.productType,
      price: parseFloat(formData.price) || 0,
      oldPrice: parseFloat(formData.oldPrice) || 0,
      discount: formData.discount,
      quantity: parseInt(formData.quantity) || 0,
      description: formData.description,
      state: formData.stockStatus,
      stockStatus: formData.stockStatus as
        | "In Stock"
        | "Out of Stock"
        | "Pre-order",
      color: colors.filter((c) => c.trim() !== ""),
      imageUrl: imagePreview,
    };

    onSave?.(productData);
    resetForm();
    onClose();
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      productName: "",
      brand: "",
      productType: "",
      price: "",
      oldPrice: "",
      discount: "",
      quantity: "0",
      description: "",
      stockStatus: "In Stock",
    });
    setColors([""]);
    // setImageFile(null);
    setImagePreview("");
  };

  // const handleSubmit = (e: React.FormEvent) => {
  //   e.preventDefault();

  //   // Validation cơ bản
  //   if (!formData.name || !formData.price) {
  //     alert("Vui lòng điền đầy đủ thông tin!");
  //     return;
  //   }

  //   console.log("📤 Submitting product data:", formData);

  //   onSave(formData); // Gửi data lên ProductManager
  // };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container" onClick={(e) => e.stopPropagation()}>
        {/* --- Header --- */}
        <div className="modal-header">
          <div className="header-text">
            <h2>Add New Product</h2>
            <p>Fill in the details to add a new product to your inventory</p>
          </div>
          <button className="btn-close" onClick={onClose}>
            <span className="material-icons-outlined">close</span>
          </button>
        </div>

        {/* --- Body --- */}
        <div className="modal-body">
          {/* Cột Trái */}
          <div className="form-column left">
            <div className="form-group">
              <label htmlFor="productName">
                Product Name <span className="required">*</span>
              </label>
              <input
                type="text"
                id="productName"
                value={formData.productName}
                onChange={handleInputChange}
                placeholder="Enter product name"
              />
            </div>

            <div className="form-group">
              <label htmlFor="brand">Brand</label>
              <input
                type="text"
                id="brand"
                value={formData.brand}
                onChange={handleInputChange}
                placeholder="Enter brand name"
              />
            </div>

            <div className="form-group">
              <label htmlFor="productType">Product Type (Category)</label>
              <select
                id="productType"
                value={formData.productType}
                onChange={handleInputChange}
                disabled={loadingCategories}
              >
                <option value="">
                  {loadingCategories ? "Đang tải..." : "Chọn danh mục"}
                </option>
                {categories.map((category) => (
                  <option key={category.id} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
              {categories.length === 0 && !loadingCategories && (
                <small style={{ color: "#6b7280", fontSize: "0.8rem" }}>
                  Chưa có danh mục nào. Vui lòng tạo danh mục trước.
                </small>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="price">
                  Price <span className="required">*</span>
                </label>
                <div className="input-icon-wrapper">
                  <span className="icon">$</span>
                  <input
                    type="number"
                    id="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    placeholder="0.00"
                    step="0.01"
                  />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="oldPrice">Old Price</label>
                <div className="input-icon-wrapper">
                  <span className="icon">$</span>
                  <input
                    type="number"
                    id="oldPrice"
                    value={formData.oldPrice}
                    onChange={handleInputChange}
                    placeholder="0.00"
                    step="0.01"
                  />
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="discount">
                  Discount <span className="optional">(Optional)</span>
                </label>
                <div className="input-icon-wrapper right">
                  <input
                    type="number"
                    id="discount"
                    value={formData.discount}
                    onChange={handleInputChange}
                    placeholder="0"
                  />
                  <span className="icon">%</span>
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="quantity">Quantity</label>
                <input
                  type="number"
                  id="quantity"
                  value={formData.quantity}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                rows={3}
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Enter product description..."
              ></textarea>
            </div>
          </div>

          {/* Cột Phải */}
          <div className="form-column right">
            {/* Upload Image */}
            <div className="form-group">
              <label>Product Image</label>
              <div className="upload-area">
                {imagePreview ? (
                  <div className="image-preview">
                    <img src={imagePreview} alt="Preview" />
                    <button
                      type="button"
                      className="btn-remove-image"
                      onClick={() => {
                        // setImageFile(null);
                        setImagePreview("");
                      }}
                    >
                      <span className="material-icons-outlined">close</span>
                    </button>
                  </div>
                ) : (
                  <div className="upload-content">
                    <span className="material-icons-outlined upload-icon">
                      cloud_upload
                    </span>
                    <p>Drag and drop image here</p>
                    <span className="or-text">or</span>
                    <label htmlFor="file-input" className="btn-browse">
                      Browse Files
                    </label>
                    <input
                      type="file"
                      id="file-input"
                      accept="image/*"
                      onChange={handleImageChange}
                      style={{ display: "none" }}
                    />
                    <p className="file-hint">PNG, JPG, GIF up to 10MB</p>
                  </div>
                )}
              </div>
            </div>

            {/* Colors */}
            <div className="form-group">
              <label>Available Colors</label>
              <div className="color-inputs">
                {colors.map((color, index) => (
                  <div key={index} className="color-input-row">
                    <input
                      type="text"
                      value={color}
                      onChange={(e) => handleColorChange(index, e.target.value)}
                      placeholder="Enter color (e.g., Red, Blue, #FF0000)"
                    />
                    {colors.length > 1 && (
                      <button
                        type="button"
                        className="btn-remove-color"
                        onClick={() => removeColor(index)}
                      >
                        <span className="material-icons-outlined">close</span>
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  className="btn-add-color"
                  onClick={addColorInput}
                >
                  <span className="material-icons-outlined">add</span>
                  Add Color
                </button>
              </div>
            </div>

            {/* Stock Status */}
            <div className="form-group">
              <label>Stock Status</label>
              <div className="radio-group">
                <div className="radio-item">
                  <input
                    type="radio"
                    id="in-stock"
                    name="stock-status"
                    checked={formData.stockStatus === "In Stock"}
                    onChange={() => handleStockStatusChange("In Stock")}
                  />
                  <label htmlFor="in-stock">In Stock</label>
                </div>
                <div className="radio-item">
                  <input
                    type="radio"
                    id="out-of-stock"
                    name="stock-status"
                    checked={formData.stockStatus === "Out of Stock"}
                    onChange={() => handleStockStatusChange("Out of Stock")}
                  />
                  <label htmlFor="out-of-stock">Out of Stock</label>
                </div>
                <div className="radio-item">
                  <input
                    type="radio"
                    id="pre-order"
                    name="stock-status"
                    checked={formData.stockStatus === "Pre-order"}
                    onChange={() => handleStockStatusChange("Pre-order")}
                  />
                  <label htmlFor="pre-order">Pre-order</label>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* --- Footer --- */}
        <div className="modal-footer">
          <button className="btn-cancel" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-save" onClick={handleSave}>
            <span className="material-icons-outlined">save</span>
            Save Product
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddProductPopup;
