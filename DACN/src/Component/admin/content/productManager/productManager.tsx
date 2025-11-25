import React, { useState } from "react";
import "./ProductManager.scss";
import AddProductPopup from "../addProductPopup/addProductPopup";
import ProductDetailModal from "../productDetailPopup/productDetailPopup";
import type { ProductType } from "../../../../types/product";

// Dữ liệu mẫu với thông tin đầy đủ
const mockProducts: ProductType[] = [
  {
    id: 1,
    name: "SmartLock Pro X1",
    sku: "SL-X1-001",
    category: "Smart Lock",
    price: 299.99,
    stockStatus: "In Stock",
    image: "https://placehold.co/40x40?text=Lock",
    productName: "SmartLock Pro X1",
    productType: "Smart Lock",
    imageUrl: "https://placehold.co/400x400?text=SmartLock",
    oldPrice: 399.99,
    state: "In Stock",
    discount: "25",
    description: "Advanced smart lock with fingerprint and mobile app control",
    brand: "SecureHome",
    color: ["#000000", "#C0C0C0"],
    quantity: 50,
  },
  {
    id: 2,
    name: "SecureView 360 Camera",
    sku: "SV-360-002",
    category: "Camera",
    price: 199.99,
    stockStatus: "In Stock",
    image: "https://placehold.co/40x40?text=Cam",
    productName: "SecureView 360 Camera",
    productType: "Camera",
    imageUrl: "https://placehold.co/400x400?text=Camera",
    oldPrice: 249.99,
    state: "In Stock",
    discount: "20",
    description: "360-degree panoramic view camera with night vision",
    brand: "SecureHome",
    color: ["#FFFFFF"],
    quantity: 100,
  },
  {
    id: 3,
    name: "ClimateControl Smart",
    sku: "CC-SM-003",
    category: "Thermostat",
    price: 179.99,
    stockStatus: "Out of Stock",
    image: "https://placehold.co/40x40?text=Thermo",
    productName: "ClimateControl Smart",
    productType: "Thermostat",
    imageUrl: "https://placehold.co/400x400?text=Thermostat",
    oldPrice: 229.99,
    state: "Out of Stock",
    description: "Smart thermostat with learning capability and remote control",
    brand: "SecureHome",
    color: ["#FFFFFF", "#000000"],
    quantity: 0,
  },
  {
    id: 4,
    name: "LumiSmart RGB Bulb",
    sku: "LS-RGB-004",
    category: "Lighting",
    price: 49.99,
    stockStatus: "In Stock",
    image: "https://placehold.co/40x40?text=Bulb",
    productName: "LumiSmart RGB Bulb",
    productType: "Smart Bulb",
    imageUrl: "https://placehold.co/400x400?text=Smart+Bulb",
    oldPrice: 69.99,
    state: "In Stock",
    discount: "30",
    description:
      "Multicolor RGB smart bulb, compatible with Alexa and Google Home",
    brand: "SecureHome",
    color: ["#FF0000", "#00FF00", "#0000FF"],
    quantity: 200,
  },
  {
    id: 5,
    name: "DoorGuard Video Bell",
    sku: "DG-VB-005",
    category: "Security",
    price: 159.99,
    stockStatus: "In Stock",
    image: "https://placehold.co/40x40?text=Bell",
    productName: "DoorGuard Video Bell",
    productType: "Video Doorbell",
    imageUrl: "https://placehold.co/400x400?text=Video+Doorbell",
    oldPrice: 199.99,
    state: "In Stock",
    discount: "20",
    description: "Video doorbell with motion detection and two-way audio",
    brand: "SecureHome",
    color: ["#FFFFFF", "#000000"],
    quantity: 75,
  },
  {
    id: 6,
    name: "MotionSense Pro",
    sku: "MS-PRO-006",
    category: "Security",
    price: 79.99,
    stockStatus: "In Stock",
    image: "https://placehold.co/40x40?text=Motion",
    productName: "MotionSense Pro",
    productType: "Motion Sensor",
    imageUrl: "https://placehold.co/400x400?text=Motion+Sensor",
    oldPrice: 99.99,
    state: "In Stock",
    discount: "20",
    description: "Advanced motion sensor with adjustable sensitivity",
    brand: "SecureHome",
    color: ["#FFFFFF"],
    quantity: 150,
  },
  {
    id: 7,
    name: "PowerSmart Plug Mini",
    sku: "PS-PM-007",
    category: "Lighting",
    price: 29.99,
    stockStatus: "In Stock",
    image: "https://placehold.co/40x40?text=Plug",
    productName: "PowerSmart Plug Mini",
    productType: "Smart Plug",
    imageUrl: "https://placehold.co/400x400?text=Smart+Plug",
    oldPrice: 39.99,
    state: "In Stock",
    discount: "25",
    description: "Smart plug with energy monitoring and scheduling",
    brand: "SecureHome",
    color: ["#FFFFFF"],
    quantity: 300,
  },
  {
    id: 8,
    name: "WindowGuard Sensor",
    sku: "WG-SEN-008",
    category: "Security",
    price: 39.99,
    stockStatus: "Out of Stock",
    image: "https://placehold.co/40x40?text=Sensor",
    productName: "WindowGuard Sensor",
    productType: "Window Sensor",
    imageUrl: "https://placehold.co/400x400?text=Window+Sensor",
    oldPrice: 49.99,
    state: "Out of Stock",
    description: "Window sensor with tamper detection and low battery alert",
    brand: "SecureHome",
    color: ["#FFFFFF"],
    quantity: 0,
  },
];

const ProductManager: React.FC = () => {
  const [isAddPopupOpen, setIsAddPopupOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductType | null>(
    null
  );

  const handleAddProduct = (data: any) => {
    console.log("New product data:", data);
    setIsAddPopupOpen(false);
  };

  const handleViewProduct = (product: ProductType) => {
    setSelectedProduct(product);
    setIsDetailModalOpen(true);
  };

  const handleEditProduct = (product: ProductType) => {
    console.log("Edit product:", product);
    setIsDetailModalOpen(false);
    // TODO: Mở popup edit hoặc navigate đến trang edit
  };

  return (
    <div className="product-manager-content">
      {/* --- Action Toolbar --- */}
      <div className="toolbar-wrapper">
        <button className="btn-add-new" onClick={() => setIsAddPopupOpen(true)}>
          <span className="material-icons-outlined">add</span>
          Add New Product
        </button>

        <div className="filters-group">
          <div className="search-box">
            <span className="material-icons-outlined search-icon">search</span>
            <input type="text" placeholder="Search products..." />
          </div>

          <select title="Category" className="category-select">
            <option>All Categories</option>
            <option>Smart Lock</option>
            <option>Camera</option>
            <option>Lighting</option>
            <option>Security</option>
          </select>

          <button className="btn-filter">
            <span className="material-icons-outlined">filter_list</span>
          </button>
        </div>
      </div>

      {/* --- Product Table --- */}
      <div className="table-container">
        <table className="product-table">
          <thead>
            <tr>
              <th className="checkbox-col">
                <input title="Select All" type="checkbox" />
              </th>
              <th>Image</th>
              <th>Product Name</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {mockProducts.map((product) => (
              <tr key={product.id}>
                <td className="checkbox-col">
                  <input title={`Select ${product.name}`} type="checkbox" />
                </td>
                <td
                  onClick={() => handleViewProduct(product)}
                  style={{ cursor: "pointer" }}
                >
                  <div className="img-wrapper">
                    <img src={product.image} alt={product.name} />
                  </div>
                </td>
                <td
                  onClick={() => handleViewProduct(product)}
                  style={{ cursor: "pointer" }}
                >
                  <div className="product-name">{product.name}</div>
                  <div className="product-sku">SKU: {product.sku}</div>
                </td>
                <td className="text-category">{product.category}</td>
                <td className="text-price">${product.price}</td>
                <td>
                  <span
                    className={`status-badge ${
                      product.stockStatus === "In Stock"
                        ? "in-stock"
                        : "out-stock"
                    }`}
                  >
                    <span className="dot"></span>
                    {product.stockStatus}
                  </span>
                </td>
                <td>
                  <div className="action-buttons">
                    <button className="btn-icon edit">
                      <span className="material-icons-outlined">edit</span>
                    </button>
                    <button className="btn-icon delete">
                      <span className="material-icons-outlined">delete</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* --- Pagination --- */}
      <div className="pagination-wrapper">
        <nav className="pagination">
          <button className="page-item">
            <span className="material-icons-outlined">chevron_left</span>
          </button>
          <button className="page-item active">1</button>
          <button className="page-item">2</button>
          <button className="page-item">3</button>
          <button className="page-item">
            <span className="material-icons-outlined">chevron_right</span>
          </button>
        </nav>
      </div>

      {/* Add Product Popup */}
      <AddProductPopup
        isOpen={isAddPopupOpen}
        onClose={() => setIsAddPopupOpen(false)}
        onSave={handleAddProduct}
      />

      {/* Product Detail Modal */}
      <ProductDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        product={selectedProduct}
        onEdit={handleEditProduct}
      />
    </div>
  );
};

export default ProductManager;
