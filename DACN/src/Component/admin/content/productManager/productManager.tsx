import React, { useEffect, useState } from "react";
import "./ProductManager.scss";
import AddProductPopup from "../addProductPopup/addProductPopup";
import ProductDetailModal from "../productDetailPopup/productDetailPopup";
import type { ProductType } from "../../../../types/product";
import { useStore } from "../../../../context/StoreContext"; // Import hook

// Format number as Vietnamese đồng (no fractional digits)
const formatVND = (value: number) => {
  try {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    // fallback
    return value.toLocaleString();
  }
};

const ProductManager: React.FC = () => {
  const { store } = useStore(); // Lấy store từ Context
  const [products, setProducts] = useState<ProductType[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const PAGE_SIZE = 8;

  const [isAddPopupOpen, setIsAddPopupOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductType | null>(
    null
  );

  // Fetch paginated products whenever currentPage changes
  useEffect(() => {
    // ===== QUAN TRỌNG: Kiểm tra store đã load chưa =====
    if (!store || !store.id) {
      console.log("⏳ Waiting for store to load...");
      return;
    }

    const storeId = store.id; // Lấy từ Context

    let mounted = true;
    const controller = new AbortController();

    const fetchPage = async (page: number) => {
      setLoading(true);
      setError(null);
      try {
        // Thay STORE_ID bằng storeId từ context
        const res = await fetch(
          `/api/products?storeId=${storeId}&page=${page}&limit=${PAGE_SIZE}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const body = await res.json();

        let data: any[] = [];
        let total = 0;
        if (Array.isArray(body)) {
          data = body;
          total = body.length;
        } else if (body && Array.isArray(body.products)) {
          data = body.products;
          total =
            typeof body.total === "number"
              ? body.total
              : Number(res.headers.get("x-total-count")) || data.length;
        } else {
          data = [];
          total = 0;
        }

        if (!mounted) return;

        const mapped = (data ?? []).map((p: any) => {
          const qty = Number(p.quantity ?? 0);
          const computedStock = qty <= 0 ? "Out of Stock" : "In Stock";
          return {
            id: p.id,
            name: p.name ?? p.productName ?? "",
            sku: p.sku ?? "",
            category: p.category ?? "",
            price: Number(p.price ?? 0),
            stockStatus: p.stockStatus ?? computedStock,
            image: p.image ?? p.imageUrl ?? "",
            productName: p.productName ?? "",
            productType: p.productType ?? "",
            imageUrl: p.imageUrl ?? "",
            oldPrice: p.oldPrice ?? 0,
            state: p.state ?? "",
            discount: p.discount ?? undefined,
            description: p.description ?? "",
            brand: p.brand ?? "",
            color: Array.isArray(p.color) ? p.color : p.color ? [p.color] : [],
            quantity: Number(p.quantity ?? 0),
          } as ProductType;
        });

        setProducts(mapped);
        const pages = Math.max(
          1,
          Math.ceil((total || mapped.length) / PAGE_SIZE)
        );
        setTotalPages(pages);
      } catch (e: any) {
        if (e.name === "AbortError") return;
        setError(String(e?.message ?? e));
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchPage(currentPage);

    return () => {
      mounted = false;
      controller.abort();
    };
  }, [currentPage, store]); // Thêm store vào dependency

  // clamp current page when totalPages changes
  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
    if (currentPage < 1) setCurrentPage(1);
  }, [totalPages]);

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
            {loading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center" }}>
                  Loading products...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", color: "red" }}>
                  Error: {error}
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center" }}>
                  No products found
                </td>
              </tr>
            ) : (
              products.map((product) => (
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
                  <td className="text-price">
                    {formatVND(Number(product.price ?? 0))}
                  </td>
                  <td>
                    {(() => {
                      const raw = String(product.stockStatus ?? "");
                      const key = raw.toUpperCase().replace(/\s+/g, "_");
                      let display = raw;
                      let cls = "out-stock";
                      if (key === "IN_STOCK") {
                        display = "In Stock";
                        cls = "in-stock";
                      } else if (key === "OUT_OF_STOCK") {
                        display = "Out of Stock";
                        cls = "out-stock";
                      } else if (key.includes("PRE")) {
                        display = "Pre-order";
                        cls = "pre-order";
                      }
                      return (
                        <span className={`status-badge ${cls}`}>
                          <span className="dot"></span>
                          {display}
                        </span>
                      );
                    })()}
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
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* --- Pagination --- */}
      <div className="pagination-wrapper">
        <nav className="pagination">
          <button
            className="page-item"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
          >
            <span className="material-icons-outlined">chevron_left</span>
          </button>

          {/* Build page items according to rules:
              - If totalPages <= 6: show all pages
              - If totalPages > 6: smart ellipsis per spec
          */}
          {(() => {
            const items: (number | "ellipsis")[] = [];
            if (totalPages <= 6) {
              for (let i = 1; i <= totalPages; i++) items.push(i);
            } else {
              // totalPages > 6
              if (currentPage <= 3) {
                // start range
                items.push(1, 2, 3, "ellipsis", totalPages - 1, totalPages);
              } else if (currentPage >= totalPages - 2) {
                // end range (last 3 pages)
                items.push(
                  1,
                  2,
                  "ellipsis",
                  totalPages - 2,
                  totalPages - 1,
                  totalPages
                );
              } else {
                // middle
                items.push(
                  1,
                  2,
                  "ellipsis",
                  currentPage - 1,
                  currentPage,
                  currentPage + 1,
                  "ellipsis",
                  totalPages
                );
              }
            }

            return items.map((it, idx) =>
              it === "ellipsis" ? (
                <span key={`e-${idx}`} className="page-ellipsis">
                  …
                </span>
              ) : (
                <button
                  key={it}
                  className={`page-item ${it === currentPage ? "active" : ""}`}
                  onClick={() => setCurrentPage(it)}
                >
                  {it}
                </button>
              )
            );
          })()}

          <button
            className="page-item"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage >= totalPages}
          >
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
