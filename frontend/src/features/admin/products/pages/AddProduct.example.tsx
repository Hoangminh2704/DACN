// Example: AddProduct.tsx (Integration Guide)
import React, { useState } from "react";
import ProductAttributes from "../components/ProductAttributes/ProductAttributes";
import ProductVariants, {
  type ProductVariant,
} from "../components/ProductVariants/ProductVariants";
import axios from "axios";
import "./AddProduct.example.scss";

interface ProductFormData {
  productName: string;
  category: string;
  sku: string;
  price: number;
  quantity: number;
  description: string;
  imageUrl: string;
  imageUrls: string[];
  // NEW JSONB FIELDS
  attributes?: Record<string, string | number | boolean>;
  variants?: ProductVariant[];
}

const AddProduct: React.FC = () => {
  const [formData, setFormData] = useState<ProductFormData>({
    productName: "",
    category: "",
    sku: "",
    price: 0,
    quantity: 0,
    description: "",
    imageUrl: "",
    imageUrls: [],
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handle basic field changes
  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        name === "price" || name === "quantity"
          ? parseFloat(value) || 0
          : value,
    }));
  };

  // Handle attributes change from ProductAttributes component
  const handleAttributesChange = (
    attributes: Record<string, string | number | boolean>
  ) => {
    setFormData((prev) => ({
      ...prev,
      attributes: Object.keys(attributes).length > 0 ? attributes : undefined,
    }));
  };

  // Handle variants change from ProductVariants component
  const handleVariantsChange = (variants: ProductVariant[]) => {
    setFormData((prev) => ({
      ...prev,
      variants: variants.length > 0 ? variants : undefined,
    }));
  };

  // Submit form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Get storeId from localStorage or context
      const storeId =
        localStorage.getItem("current_store_id") || "default-store";

      // Prepare payload
      const payload = {
        storeId,
        ...formData,
        // If variants exist, calculate total quantity
        quantity: formData.variants
          ? formData.variants.reduce((sum, v) => sum + v.stock, 0)
          : formData.quantity,
      };

      console.log("📤 Submitting Product:", payload);

      // API Call
      const response = await axios.post("/api/products", payload, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          "Content-Type": "application/json",
        },
      });

      console.log("✅ Product Created:", response.data);
      alert("Product created successfully!");

      // Reset form
      setFormData({
        productName: "",
        category: "",
        sku: "",
        price: 0,
        quantity: 0,
        description: "",
        imageUrl: "",
        imageUrls: [],
      });
    } catch (error: any) {
      console.error("❌ Error creating product:", error);
      alert(`Error: ${error.response?.data?.error || error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="add-product">
      <div className="add-product__header">
        <h1>Add New Product</h1>
        <p>Create a new product with dynamic attributes and variants</p>
      </div>

      <form onSubmit={handleSubmit} className="add-product__form">
        {/* Basic Information */}
        <section className="form-section">
          <h2 className="form-section__title">📋 Basic Information</h2>

          <div className="form-group">
            <label htmlFor="productName">Product Name *</label>
            <input
              type="text"
              id="productName"
              name="productName"
              value={formData.productName}
              onChange={handleInputChange}
              required
              placeholder="e.g., iPhone 15 Pro Max"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="category">Category</label>
              <input
                type="text"
                id="category"
                name="category"
                value={formData.category}
                onChange={handleInputChange}
                placeholder="e.g., Smartphones"
              />
            </div>

            <div className="form-group">
              <label htmlFor="sku">SKU</label>
              <input
                type="text"
                id="sku"
                name="sku"
                value={formData.sku}
                onChange={handleInputChange}
                placeholder="e.g., IP15-PRO-MAX"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="price">Base Price *</label>
              <input
                type="number"
                id="price"
                name="price"
                value={formData.price}
                onChange={handleInputChange}
                required
                min="0"
                step="1000"
                placeholder="29990000"
              />
            </div>

            <div className="form-group">
              <label htmlFor="quantity">
                Quantity{" "}
                {formData.variants && "(Auto-calculated from variants)"}
              </label>
              <input
                type="number"
                id="quantity"
                name="quantity"
                value={formData.quantity}
                onChange={handleInputChange}
                disabled={!!formData.variants}
                min="0"
                placeholder="10"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows={4}
              placeholder="Product description..."
            />
          </div>
        </section>

        {/* Product Attributes (JSONB) */}
        <ProductAttributes
          value={formData.attributes}
          onChange={handleAttributesChange}
        />

        {/* Product Variants (JSONB) */}
        <ProductVariants
          value={formData.variants}
          basePrice={formData.price}
          onChange={handleVariantsChange}
        />

        {/* Submit Button */}
        <div className="form-actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => window.history.back()}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn--primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Creating..." : "✅ Create Product"}
          </button>
        </div>

        {/* Debug Preview */}
        {process.env.NODE_ENV === "development" && (
          <details className="form-debug">
            <summary>🔍 Debug: Form Data Preview</summary>
            <pre>{JSON.stringify(formData, null, 2)}</pre>
          </details>
        )}
      </form>
    </div>
  );
};

export default AddProduct;
