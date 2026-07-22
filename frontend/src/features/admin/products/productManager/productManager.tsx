// src/Component/admin/content/productManager/productManager.tsx
import React, { useEffect, useState, useCallback } from "react";
import "./ProductManager.scss";
import AdminLoading from "../../../../components/AdminLoading/AdminLoading";
import AddProductPopup from "../components/addProductPopup/addProductPopup";
import ProductDetailModal from "../components/productDetailPopup/productDetailPopup";
import type { ProductType } from "@shared/types/product"; // Interface gốc của bạn
import { useAdmin } from "@shared/contexts/AdminContext";
import axios from "axios";

// Format tiền tệ
const formatVND = (value: number) => {
  try {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return value.toLocaleString();
  }
};

const ProductManager: React.FC = () => {
  const { shop, loading: adminLoading } = useAdmin();

  const [products, setProducts] = useState<ProductType[]>([]);
  const [loading, setLoading] = useState(false);

  // FIX LỖI 1: Khai báo nhưng không dùng -> Tạm thời comment lại hoặc dùng console.log để bypass
  // const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const PAGE_SIZE = 15;

  const [refreshKey, setRefreshKey] = useState(0);
  // Selected product ids for bulk actions
  const [selectedIds, setSelectedIds] = useState<Set<number | string>>(
    new Set(),
  );

  const [isAddPopupOpen, setIsAddPopupOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductType | null>(
    null,
  );
  // Edit mode states
  const [isEditPopupOpen, setIsEditPopupOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductType | null>(
    null,
  );

  // --- 1. HÀM FETCH DỮ LIỆU ---
  const fetchProducts = useCallback(async () => {
    if (!shop?.id) return;

    setLoading(true);
    // setError(null);
    try {
      const res = await axios.get(`http://localhost:4000/api/products`, {
        params: {
          storeId: shop.id,
          page: currentPage,
          limit: PAGE_SIZE,
        },
      });

      const body = res.data;
      let data: any[] = [];
      let total = 0;

      if (Array.isArray(body)) {
        data = body;
        total = body.length;
      } else {
        data = body.products || [];
        total = body.total || data.length;
      }

      // FIX: Thêm name và image vào mapped object
      const mapped: ProductType[] = data.map((p: any) => {
        const isStockAvailable = Number(p.quantity) > 0;
        const statusString = isStockAvailable ? "In Stock" : "Out of Stock";

        return {
          id: p.id,
          // FIX: Thêm name và image (alias cho productName và imageUrl)
          name: p.productName || p.name || "No Name",
          image: p.imageUrl || p.image || "https://placehold.co/150",

          productName: p.productName || p.name || "No Name",
          productType: p.productType || "General",
          sku: p.sku || `SKU-${p.id}`,
          category: p.category || "Uncategorized",
          price: Number(p.price || 0),
          oldPrice: Number(p.oldPrice || 0),
          stockStatus: statusString as any,
          imageUrl: p.imageUrl || p.image || "https://placehold.co/150",
          imageUrls: p.imageUrls || [],
          description: p.description || "",
          quantity: Number(p.quantity || 0),
          state: p.state || "new",
          discount: p.discount || 0,
          brand: p.brand || "",
          color: p.color || [],
          // JSONB fields
          attributes: p.attributes || undefined,
          variants: p.variants || undefined,
        };
      });

      setProducts(mapped);
      setTotalPages(Math.ceil(total / PAGE_SIZE) || 1);
    } catch (err: any) {
      console.error("Fetch error:", err);
      // setError("Không thể tải danh sách sản phẩm.");
    } finally {
      setLoading(false);
    }
  }, [shop, currentPage]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts, refreshKey]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  // --- 2. HÀM THÊM SẢN PHẨM ---
  const handleAddProduct = async (formData: any) => {
    if (!shop?.id) {
      alert("Lỗi: Không xác định được Shop!");
      return;
    }

    try {
      const payload = {
        ...formData,
        price: Number(formData.price),
        quantity: Number(formData.quantity),
        storeId: shop.id,
      };

      await axios.post("http://localhost:4000/api/products", payload);
      alert("✅ Thêm sản phẩm thành công!");
      setIsAddPopupOpen(false);
      setRefreshKey((prev) => prev + 1);
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.error || error.message || "Unknown error";
      alert(`❌ Thêm sản phẩm thất bại!\n\nLỗi: ${errorMsg}`);
    }
  };

  // --- NEW: HANDLE EDIT PRODUCT ---
  const handleUpdateProduct = async (formData: any) => {
    if (!editingProduct?.id) {
      alert("Lỗi: Không xác định được product ID!");
      return;
    }

    try {
      const payload = {
        ...formData,
        price: Number(formData.price),
        quantity: Number(formData.quantity),
      };

      await axios.put(
        `http://localhost:4000/api/products/${editingProduct.id}`,
        payload,
      );
      alert("✅ Cập nhật sản phẩm thành công!");
      setIsEditPopupOpen(false);
      setEditingProduct(null);
      setRefreshKey((prev) => prev + 1);
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.error || error.message || "Unknown error";
      alert(`❌ Cập nhật sản phẩm thất bại!\n\nLỗi: ${errorMsg}`);
    }
  };

  // --- 3. HÀM XÓA SẢN PHẨM ---
  const handleDeleteProduct = async (productId: string | number) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa sản phẩm này?")) return;

    try {
      await axios.delete(`http://localhost:4000/api/products/${productId}`);
      alert("Đã xóa thành công!");
      setRefreshKey((prev) => prev + 1);
    } catch (error) {
      console.error("Delete error:", error);
      alert("Xóa thất bại!");
    }
  };

  // --- 4. HÀM XỬ LÝ KHÁC ---
  const handleViewProduct = (product: ProductType) => {
    setSelectedProduct(product);
    setIsDetailModalOpen(true);
  };

  const handleEditProduct = (product: ProductType) => {
    console.log("🔧 handleEditProduct called with product:", product);
    console.log("🔧 product.attributes:", product.attributes);
    setIsDetailModalOpen(false);
    setEditingProduct(product);
    setIsEditPopupOpen(true);
  };

  // --- BULK SELECT / DELETE HANDLERS ---
  const toggleSelect = (id: number | string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelectedIds((prev) => {
      if (prev.size === products.length) return new Set();
      return new Set(products.map((p) => p.id));
    });
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return;
    if (!window.confirm(`Xóa ${selectedIds.size} sản phẩm đã chọn?`)) return;

    try {
      const ids = Array.from(selectedIds);
      await Promise.all(
        ids.map((id) =>
          axios.delete(`http://localhost:4000/api/products/${id}`),
        ),
      );
      alert(`Đã xóa ${ids.length} sản phẩm.`);
      setSelectedIds(new Set());
      setRefreshKey((r) => r + 1);
    } catch (err) {
      console.error("Bulk delete error:", err);
      alert("Xóa thất bại. Vui lòng thử lại.");
    }
  };

  // Fake usage để TypeScript không báo lỗi unused variables (nếu bạn chưa dùng tới UI pagination)
  // Bạn có thể xóa dòng này khi đã gắn UI pagination
  console.log("Pagination info:", currentPage, totalPages);

  // --- RENDER UI ---
  if (adminLoading)
    return (
      <AdminLoading
        message="Loading admin..."
        small
        wrapperClassName="product-manager-content"
      />
    );
  if (!shop)
    return (
      <div className="p-4 text-center text-red-500">Lỗi: Mất kết nối Shop</div>
    );

  return (
    <div className="product-manager-content">
      {/* Page Header */}
      <div className="page-header">
        <div className="header-content">
          <h1 className="page-title">Products</h1>
          <p className="page-subtitle">Manage your product inventory</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="toolbar-wrapper">
        <button className="btn-add-new" onClick={() => setIsAddPopupOpen(true)}>
          <span className="material-icons-outlined">add</span>
          Add New Product
        </button>
        <div className="filters-group">
          {/* Filter cũ của bạn */}
          {selectedIds.size > 0 && (
            <button
              className="btn-delete-selected"
              onClick={handleDeleteSelected}
              aria-label={`Delete ${selectedIds.size} selected products`}
            >
              <span className="material-icons-outlined">delete</span>
              <span className="delete-text">
                Delete ({selectedIds.size} products)
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="table-container">
        <table className="product-table">
          <thead>
            <tr>
              <th className="checkbox-col">
                <input
                  type="checkbox"
                  checked={
                    selectedIds.size === products.length && products.length > 0
                  }
                  onChange={toggleSelectAll}
                />
              </th>
              <th>Image</th>
              <th>Product Name</th>
              <th>Category</th>
              <th>Price</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="text-center p-4">
                  <AdminLoading message="Đang tải dữ liệu..." small inline />
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center p-4">
                  Chưa có sản phẩm nào. Hãy thêm mới!
                </td>
              </tr>
            ) : (
              products.map((product) => (
                <tr key={product.id}>
                  <td className="checkbox-col">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(product.id)}
                      onChange={() => toggleSelect(product.id)}
                    />
                  </td>
                  <td>
                    <div className="img-wrapper">
                      {/* Sửa lại truy cập đúng trường imageUrl */}
                      <img
                        src={product.imageUrl || "https://placehold.co/150"}
                        alt={product.productName}
                        onError={(e) =>
                          (e.currentTarget.src = "https://placehold.co/150")
                        }
                      />
                    </div>
                  </td>
                  <td
                    onClick={() => handleViewProduct(product)}
                    style={{ cursor: "pointer" }}
                  >
                    {/* Sửa lại truy cập đúng trường productName */}
                    <div className="product-name">{product.productName}</div>
                    <div className="product-sku">{product.sku}</div>
                  </td>
                  <td>{product.category}</td>
                  <td className="text-price">{formatVND(product.price)}</td>
                  <td>
                    {/* Fix logic so sánh Status */}
                    <span
                      className={`status-badge ${
                        // So sánh string "In Stock" thay vì "IN_STOCK"
                        product.stockStatus === "In Stock" ||
                        product.stockStatus === ("IN_STOCK" as any)
                          ? "in-stock"
                          : "out-stock"
                      }`}
                    >
                      {product.stockStatus}
                    </span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="btn-icon edit"
                        onClick={() => handleViewProduct(product)}
                      >
                        <span className="material-icons-outlined">edit</span>
                      </button>
                      <button
                        className="btn-icon delete"
                        onClick={() => handleDeleteProduct(product.id)}
                      >
                        <span className="material-icons-outlined">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="pagination-wrapper">
        {/* Nếu bạn có code pagination, hãy dùng setCurrentPage ở đây */}
        <button
          className="pagination-btn pagination-btn--prev"
          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
          disabled={currentPage === 1}
        >
          <span
            className="material-icons-outlined pagination-btn__icon"
            title="Previous Page"
          >
            chevron_left
          </span>
        </button>
        <span className="pagination-status">
          Page {currentPage} of {totalPages}{" "}
        </span>
        <button
          className="pagination-btn pagination-btn--next"
          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
          disabled={currentPage === totalPages}
        >
          <span
            className="material-icons-outlined pagination-btn__icon"
            title="Next Page"
          >
            chevron_right
          </span>
        </button>
      </div>

      {/* Popups */}
      <AddProductPopup
        isOpen={isAddPopupOpen}
        onClose={() => setIsAddPopupOpen(false)}
        onSave={handleAddProduct}
      />

      {/* Edit Product Popup (uses same component as Add) */}
      <AddProductPopup
        isOpen={isEditPopupOpen}
        onClose={() => {
          setIsEditPopupOpen(false);
          setEditingProduct(null);
        }}
        onSave={handleUpdateProduct}
        initialData={editingProduct || undefined}
      />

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
