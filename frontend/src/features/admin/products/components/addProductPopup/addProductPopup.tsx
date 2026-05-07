import React, { useState, useEffect } from "react";
import "./addProductPopup.scss";
import type { ProductType } from "@shared/types/product";
import ProductAttributes from "../ProductAttributes/ProductAttributes";
import ProductVariants, {
  type ProductVariant,
} from "../ProductVariants/ProductVariants";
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
  initialData?: ProductType; // For edit mode
}

const AddProductPopup: React.FC<addProductPopupProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
}) => {
  const { shop } = useAdmin();

  // State quản lý form data cơ bản
  const [formData, setFormData] = useState({
    productName: "",
    category: "",
    price: "",
    quantity: "0",
    description: "",
  });

  // State quản lý categories
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);

  // State cho JSONB attributes (dynamic specifications)
  const [attributes, setAttributes] = useState<
    Record<string, string | number | boolean>
  >({});

  // State cho JSONB variants (Shopee-style variants)
  const [variants, setVariants] = useState<ProductVariant[]>([]);

  // State để track xem có bật variant mode hay không
  const isVariantEnabled = variants.length > 0;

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

  // Populate form when editing (initialData provided)
  useEffect(() => {
    if (initialData) {
      console.log("🔍 Edit mode - initialData:", initialData);
      console.log("🔍 initialData.attributes:", initialData.attributes);
      console.log("🔍 typeof attributes:", typeof initialData.attributes);

      setFormData({
        productName: initialData.productName || "",
        category: initialData.category || initialData.productType || "",
        price: String(initialData.price || ""),
        quantity: String(initialData.quantity || "0"),
        description: initialData.description || "",
      });
      setImagePreview(initialData.imageUrl || "");

      // Parse attributes if it's a JSON string
      let parsedAttributes = {};
      if (initialData.attributes) {
        if (typeof initialData.attributes === "string") {
          try {
            parsedAttributes = JSON.parse(initialData.attributes);
            console.log("✅ Parsed attributes from string:", parsedAttributes);
          } catch (e) {
            console.error("❌ Failed to parse attributes:", e);
          }
        } else if (typeof initialData.attributes === "object") {
          parsedAttributes = initialData.attributes;
          console.log("✅ Attributes already object:", parsedAttributes);
        }
      }
      setAttributes(parsedAttributes);

      // Map variants to ensure they have id field
      const mappedVariants = (initialData.variants || []).map((v, idx) => ({
        ...v,
        id: v.id || `variant-${idx}`,
      }));
      setVariants(mappedVariants);
    } else {
      // Switching back to "Add" mode — reset everything
      setFormData({
        productName: "",
        category: "",
        price: "",
        quantity: "0",
        description: "",
      });
      setImagePreview("");
      setAttributes({});
      setVariants([]);
    }
  }, [initialData]);

  // Xử lý thay đổi input
  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  // Xử lý upload ảnh
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Xử lý lưu
  const handleSave = () => {
    // ✅ SHOPEE LOGIC: Validate based on variant mode
    if (!formData.productName) {
      alert("Please fill in required field: Product Name!");
      return;
    }

    // Case A: No variants - validate base price
    if (!isVariantEnabled && !formData.price) {
      alert("Please fill in Base Price!");
      return;
    }

    // Case B: Has variants - validate all variants have price/stock
    if (isVariantEnabled) {
      const invalidVariants = variants.filter(
        (v) => !v.price || v.price <= 0 || v.stock < 0
      );
      if (invalidVariants.length > 0) {
        alert(
          `Please ensure all variants have valid price (> 0) and stock (≥ 0).\n${invalidVariants.length} variant(s) need attention.`
        );
        return;
      }
    }

    // ✅ Calculate price and stock based on variant mode
    let finalPrice: number;
    let finalQuantity: number;

    if (isVariantEnabled) {
      // Use min price from variants
      const prices = variants.map((v) => v.price).filter((p) => p > 0);
      finalPrice = prices.length > 0 ? Math.min(...prices) : 0;

      // Use total stock from all variants
      finalQuantity = variants.reduce((sum, v) => sum + (v.stock || 0), 0);
    } else {
      // Use base inputs
      finalPrice = parseFloat(formData.price) || 0;
      finalQuantity = parseInt(formData.quantity) || 0;
    }

    const productData: Partial<ProductType> = {
      productName: formData.productName,
      name: formData.productName, // Backend expects 'name' field
      category: formData.category,
      price: finalPrice,
      quantity: finalQuantity,
      description: formData.description,
      imageUrl: imagePreview,
      // JSONB fields
      attributes: Object.keys(attributes).length > 0 ? attributes : undefined,
      variants: variants.length > 0 ? variants : undefined,
    };

    console.log("📤 Submitting product with JSONB data:", productData);
    console.log(`📊 Price: ${finalPrice} | Stock: ${finalQuantity}`);
    console.log(
      `🎯 Mode: ${isVariantEnabled ? "VARIANT MODE" : "SIMPLE MODE"}`
    );
    onSave?.(productData);
    resetForm();
    onClose();
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      productName: "",
      category: "",
      price: "",
      quantity: "0",
      description: "",
    });
    setAttributes({});
    setVariants([]);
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
      <div
        className="modal-container modal-container-wide"
        onClick={(e) => e.stopPropagation()}
      >
        {/* --- Header --- */}
        <div className="modal-header">
          <div className="header-text">
            <h2>{initialData ? "Edit Product" : "Add New Product"}</h2>
            <p>
              {initialData
                ? "Update product details with dynamic specifications and variants"
                : "Fill in the details to add a new product with dynamic specifications and variants"}
            </p>
          </div>
          <button className="btn-close" onClick={onClose}>
            <span className="material-icons-outlined">close</span>
          </button>
        </div>

        {/* --- Body --- */}
        <div className="modal-body modal-body-scrollable">
          {/* SECTION 1: Basic Information */}
          <div className="form-section">
            <h3 className="section-title">Basic Information</h3>
            <div className="form-row">
              <div className="form-group flex-2">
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

              <div className="form-group flex-1">
                <label htmlFor="category">Category</label>
                <select
                  id="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  disabled={loadingCategories}
                >
                  <option value="">
                    {loadingCategories ? "Loading..." : "Select category"}
                  </option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.name}>
                      {category.name}
                    </option>
                  ))}
                </select>
                {categories.length === 0 && !loadingCategories && (
                  <small style={{ color: "#6b7280", fontSize: "0.8rem", display: "block", marginTop: "4px" }}>
                    No categories available. Please create categories first.
                  </small>
                )}
              </div>
            </div>

            {/* ✅ SHOPEE LOGIC: Only show Base Price/Stock when NO variants */}
            {!isVariantEnabled && (
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="price">
                    Base Price <span className="required">*</span>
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
                  <label htmlFor="quantity">Stock Quantity</label>
                  <input
                    type="number"
                    id="quantity"
                    value={formData.quantity}
                    onChange={handleInputChange}
                  />
                </div>
              </div>
            )}

            {/* ℹ️ Info message when variants are enabled */}
            {isVariantEnabled && (
              <div className="form-info-box">
                <span className="material-icons-outlined">info</span>
                <p>
                  <strong>Variant Mode Active:</strong> Price and stock are
                  managed individually for each variant in the table below.
                </p>
              </div>
            )}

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
                      onClick={() => setImagePreview("")}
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
                      className="hidden-file-input"
                    />
                    <p className="file-hint">PNG, JPG, GIF up to 10MB</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* SECTION 2: Product Attributes (Dynamic Specifications) */}
          <div className="form-section">
            <h3 className="section-title">
              Product Specifications (Dynamic Attributes)
            </h3>
            <p className="section-hint">
              Add custom specifications like Screen Size, RAM, Processor, etc.
            </p>
            <ProductAttributes value={attributes} onChange={setAttributes} />
          </div>

          {/* SECTION 3: Product Variants (Shopee-style) */}
          <div className="form-section">
            <h3 className="section-title">Product Variants (Shopee-style)</h3>
            <p className="section-hint">
              Create variants like Color × Size with individual pricing and
              stock
            </p>
            <ProductVariants value={variants} onChange={setVariants} />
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
