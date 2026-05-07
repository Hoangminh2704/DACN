import React, { useState, useEffect } from "react";
import "./ProductGrid.scss";
import Card from "@shared/components/ui/Card/Card";
import { useStore } from "@shared/contexts/StoreContext"; // Import hook
import {
  Sort,
  ArrowLeftPagination,
  ArrowRightPagination,
  NoProductSelectIcon,
} from "@assets/svg/svg";
// import { smartSearch } from "../../Utils/semanticSearch";
// import { STORE_ID } from "../Constants";

interface ProductData {
  id: number;
  productType: string;
  productName: string;
  imageUrl: string;
  price: number;
  oldPrice: number;
  discount?: string;
  state: string;
  order: number;
  type: string;
  brand: string;
  size: string[];
  color: string[];
  quantity: number;
  description?: string;
  rating?: {
    rate: number;
    count: number;
  };
}

interface FilterOptions {
  type: string;
  brand: string;
}

interface ProductGridProps {
  currentFilter: FilterOptions;
  onTypeFilter: (type: string) => void;
  searchKeyword?: string; // Thêm prop search
}

const ProductGrid: React.FC<ProductGridProps> = ({
  currentFilter,
  onTypeFilter,
  searchKeyword = "",
}) => {
  const { store } = useStore(); // Lấy store từ Context
  const [allProducts, setAllProducts] = useState<ProductData[]>([]); // Lưu TẤT CẢ sản phẩm
  const [categories, setCategories] = useState<Array<{ name: string; isActive: boolean }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchType, setSearchType] = useState<"keyword" | "semantic">(
    "keyword"
  );
  // Update state để lưu price filters
  const [priceFilters, setPriceFilters] = useState<any>(null);

  const productsPerPage = window.innerWidth >= 1280 ? 9 : 6; // Số sản phẩm mỗi trang

  // ===== FETCH CATEGORIES FROM API =====
  useEffect(() => {
    const fetchCategories = async () => {
      if (!store || !store.id) return;

      try {
        const response = await fetch(
          `http://localhost:4000/api/stores/${store.id}/categories?isActive=true`
        );
        if (!response.ok) throw new Error("Failed to fetch categories");
        const data = await response.json();

        // Map categories to filter format
        const categoryFilters = data.map((cat: any) => ({
          name: cat.name,
          isActive: cat.isActive,
        }));

        setCategories(categoryFilters);
      } catch (err) {
        console.error("Error fetching categories:", err);
        // Fallback to empty array if fetch fails
        setCategories([]);
      }
    };

    fetchCategories();
  }, [store?.id]);

  // Use fetched categories directly from database (no fallback)
  const productTypeFilters = categories;

  // ===== FETCH PRODUCTS (BẢN CẢI TIẾN VỚI SEMANTIC SEARCH) =====
  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();

    const fetchProducts = async () => {
      // ===== QUAN TRỌNG: Kiểm tra store đã load chưa =====
      if (!store || !store.id) {
        console.log("⏳ Waiting for store to load...");
        return;
      }

      const storeId = store.id; // Lấy từ Context

      setLoading(true);
      setError(null);

      try {
        let mappedProducts: ProductData[] = [];
        let usedSearchType: "keyword" | "semantic" = "keyword";

        // ===== NẾU CÓ SEARCH KEYWORD =====
        if (searchKeyword && searchKeyword.trim()) {
          console.log("🔍 Detecting search type...");

          // Thử keyword search trước
          const keywordParams = new URLSearchParams({
            storeId: storeId, // ✅ Add storeId here
            search: searchKeyword,
          });

          if (currentFilter.type)
            keywordParams.append("type", currentFilter.type);
          if (currentFilter.brand)
            keywordParams.append("brand", currentFilter.brand);

          const keywordUrl = `http://localhost:4000/api/products?${keywordParams.toString()}`;
          const keywordRes = await fetch(keywordUrl, {
            signal: controller.signal,
          });

          if (!keywordRes.ok) throw new Error(`HTTP ${keywordRes.status}`);
          const keywordBody = await keywordRes.json();

          let keywordData: any[] = [];
          if (Array.isArray(keywordBody)) {
            keywordData = keywordBody;
          } else if (keywordBody && Array.isArray(keywordBody.products)) {
            keywordData = keywordBody.products;
          }

          // ===== NẾU KEYWORD SEARCH TRẢ VỀ ÍT KẾT QUẢ → DÙNG AI SEMANTIC SEARCH =====
          if (keywordData.length < 3) {
            console.log(
              "⚡ Keyword search returned few results, switching to AI Semantic Search..."
            );
            usedSearchType = "semantic";

            try {
              // Gọi semantic search từ chatbot backend
              const semanticRes = await fetch(
                "http://localhost:8000/semantic-search",
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ query: searchKeyword, limit: 20, storeId: store?.id }),
                  signal: controller.signal,
                }
              );

              if (semanticRes.ok) {
                const semanticBody = await semanticRes.json();
                console.log("🤖 AI Semantic Search response:", semanticBody);

                const semanticProducts = semanticBody.products || [];
                setPriceFilters(semanticBody.price_filters || null); // Lưu price filters

                if (semanticProducts.length > 0) {
                  // Lấy product IDs từ semantic search
                  const productIds = semanticProducts
                    .map((p: any) => p.id)
                    .filter((id: any) => id);

                  console.log(
                    "📋 Product IDs from semantic search:",
                    productIds
                  );

                  if (productIds.length > 0) {
                    // Fetch chi tiết sản phẩm từ backend
                    const detailsUrl = `http://localhost:4000/api/products/by-ids?ids=${productIds.join(
                      ","
                    )}&storeId=${storeId}`;
                    console.log(
                      "📡 Fetching product details from:",
                      detailsUrl
                    );

                    const detailsRes = await fetch(detailsUrl, {
                      signal: controller.signal,
                    });

                    if (detailsRes.ok) {
                      const detailsData = await detailsRes.json();
                      console.log("✅ Product details received:", detailsData);

                      // Parse response (có thể là array hoặc object với products key)
                      if (Array.isArray(detailsData)) {
                        keywordData = detailsData;
                      } else if (
                        detailsData &&
                        Array.isArray(detailsData.products)
                      ) {
                        keywordData = detailsData.products;
                      } else {
                        console.warn(
                          "⚠️ Unexpected response format from /by-ids:",
                          detailsData
                        );
                        keywordData = [];
                      }

                      console.log(
                        `✅ Loaded ${keywordData.length} products from AI search`
                      );
                    } else {
                      console.warn(
                        "⚠️ Failed to fetch product details from /by-ids, status:",
                        detailsRes.status
                      );
                    }
                  } else {
                    console.log("ℹ️ No valid product IDs from semantic search");
                  }
                } else {
                  console.log("ℹ️ AI Semantic Search returned no products");
                }
              } else {
                console.warn(
                  "⚠️ Semantic search API failed with status:",
                  semanticRes.status
                );
              }
            } catch (semanticError) {
              console.error("❌ AI Semantic Search error:", semanticError);
              // Fallback to keyword results
              usedSearchType = "keyword";
            }
          } else {
            console.log(
              `✅ Keyword search returned ${keywordData.length} results`
            );
            usedSearchType = "keyword";
          }

          // Map products
          mappedProducts = keywordData.map((p: any) => ({
            id: p.id,
            productType: p.productType || p.category || "",
            productName: p.productName || "",
            imageUrl: p.imageUrl || "",
            price: Number(p.price || 0),
            oldPrice: Number(p.oldPrice || 0),
            discount: p.discount,
            state: p.state || (p.quantity > 0 ? "available" : "sold"),
            order: p.order || 0,
            type: p.type || p.productType || "",
            brand: p.brand || "",
            size: Array.isArray(p.size) ? p.size : [],
            color: Array.isArray(p.color) ? p.color : p.color ? [p.color] : [],
            quantity: Number(p.quantity || 0),
            description: p.description || "",
            rating: p.rating || { rate: 0, count: 0 },
          }));

          console.log(
            `📦 Final mapped products count: ${mappedProducts.length}`
          );
        } else {
          // ===== KHÔNG CÓ SEARCH → FETCH BÌNH THƯỜNG =====
          console.log("📋 Normal fetch (no search)");
          usedSearchType = "keyword";

          const params = new URLSearchParams({
            storeId: storeId, // ✅ Add storeId in params
          });

          if (currentFilter.type) params.append("type", currentFilter.type);
          if (currentFilter.brand) params.append("brand", currentFilter.brand);

          const apiUrl = `http://localhost:4000/api/products?${params.toString()}`;
          const res = await fetch(apiUrl, { signal: controller.signal });

          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const body = await res.json();

          if (!mounted) return;

          let data: any[] = [];
          if (Array.isArray(body)) {
            data = body;
          } else if (body && Array.isArray(body.products)) {
            data = body.products;
          }

          mappedProducts = data.map((p: any) => ({
            id: p.id,
            productType: p.productType || p.category || "",
            productName: p.productName || "",
            imageUrl: p.imageUrl || "",
            price: Number(p.price || 0),
            oldPrice: Number(p.oldPrice || 0),
            discount: p.discount,
            state: p.state || (p.quantity > 0 ? "available" : "sold"),
            order: p.order || 0,
            type: p.type || p.productType || "",
            brand: p.brand || "",
            size: Array.isArray(p.size) ? p.size : [],
            color: Array.isArray(p.color) ? p.color : p.color ? [p.color] : [],
            quantity: Number(p.quantity || 0),
            description: p.description || "",
            rating: p.rating || { rate: 0, count: 0 },
          }));
        }

        setAllProducts(mappedProducts);
        setSearchType(usedSearchType);
      } catch (e: any) {
        if (e.name === "AbortError") return;
        console.error("Fetch error:", e);
        setError(String(e?.message ?? e));
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchProducts();

    return () => {
      mounted = false;
      controller.abort();
    };
  }, [currentFilter, searchKeyword, store]); // Thêm store vào dependency

  // Reset về trang 1 khi filter/search thay đổi
  useEffect(() => {
    setCurrentPage(1);
  }, [currentFilter, searchKeyword]);

  // ===== CHIA PAGINATION Ở FRONTEND =====
  const totalProducts = allProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalProducts / productsPerPage));
  const startIndex = (currentPage - 1) * productsPerPage;
  const endIndex = Math.min(startIndex + productsPerPage, totalProducts);
  const currentPageProducts = allProducts.slice(startIndex, endIndex); // Lấy sản phẩm của trang hiện tại

  const toggleFilter = () => {
    setIsFilterOpen(!isFilterOpen);
  };

  const handleTypeFilter = (selectedType: string, isActive: boolean) => {
    // Chỉ cho phép filter các danh mục active
    if (!isActive) {
      return; // Không làm gì nếu danh mục chưa active
    }

    const newType = currentFilter.type === selectedType ? "" : selectedType;
    onTypeFilter(newType);
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      window.scrollTo({ top: 630, behavior: "smooth" });
    }
  };

  const renderPagination = () => {
    const pageNumbers: (number | string)[] = [];

    if (totalPages < 7) {
      for (let i = 1; i <= totalPages; i++) {
        pageNumbers.push(i);
      }
    } else {
      const start = Math.max(1, currentPage - 1);
      const end = Math.min(totalPages, currentPage + 1);

      for (let i = start; i <= end; i++) {
        pageNumbers.push(i);
      }

      if (end < totalPages - 2) {
        pageNumbers.push("...");
        pageNumbers.push(totalPages - 2);
        pageNumbers.push(totalPages - 1);
        pageNumbers.push(totalPages);
      } else {
        for (let i = end + 1; i <= totalPages; i++) {
          pageNumbers.push(i);
        }
      }
    }

    return (
      <div className="pagination">
        <button
          className="pagination__button pagination__button--prev"
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={currentPage === 1}
          title="Previous Page"
        >
          <ArrowLeftPagination className="pagination__icon" />
        </button>

        {pageNumbers.map((page, index) => {
          if (typeof page === "string") {
            return (
              <span key={index} className="pagination__ellipsis">
                {page}
              </span>
            );
          }

          return (
            <button
              key={page}
              className={`pagination__button ${currentPage === page ? "pagination__button--active" : ""
                }`}
              onClick={() => handlePageChange(page as number)}
            >
              {page}
            </button>
          );
        })}

        <button
          className="pagination__button pagination__button--next"
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          title="Next Page"
        >
          <ArrowRightPagination className="pagination__icon" />
        </button>
      </div>
    );
  };

  return (
    <div className="productGrid">
      <div
        className={`productGrid__overlay ${isFilterOpen ? "productGrid__overlay--open" : ""
          }`}
        onClick={toggleFilter}
      ></div>

      <div className="productGrid__list">
        <div className="productGrid__list-header">
          <div className="productGrid__list-header-text">
            {searchKeyword && searchType === "semantic" && ""}
            {searchKeyword && searchType === "keyword" && "🔍 Search Results"}
            {!searchKeyword && "Tất cả sản phẩm"}

            {/* Hiển thị price filter info */}
            {priceFilters && (
              <div className="price-filter-info">
                {priceFilters.min && priceFilters.max && (
                  <span>
                    Giá: {(priceFilters.min / 1_000_000).toFixed(1)} -{" "}
                    {(priceFilters.max / 1_000_000).toFixed(1)} triệu
                  </span>
                )}
                {priceFilters.max && !priceFilters.min && (
                  <span>
                    Giá dưới {(priceFilters.max / 1_000_000).toFixed(1)} triệu
                  </span>
                )}
                {priceFilters.min && !priceFilters.max && (
                  <span>
                    Giá trên {(priceFilters.min / 1_000_000).toFixed(1)} triệu
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="productGrid__list-header-actions">
            <div className="productGrid__list-header-count">
              Hiển thị {totalProducts > 0 ? startIndex + 1 : 0} - {endIndex}{" "}
              trong số {totalProducts} sản phẩm
            </div>
            <div
              className="productGrid__list-header-sort"
              onClick={toggleFilter}
            >
              <Sort className="productGrid__list-header-sort-icon" />
              <span className="productGrid__list-header-sort-text">Lọc</span>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="productGrid__list-loading">
            <div className="loading-spinner">Đang tải sản phẩm...</div>
          </div>
        ) : error ? (
          <div className="productGrid__list-error">
            <div className="error-message">Lỗi: {error}</div>
          </div>
        ) : currentPageProducts.length > 0 ? (
          <div className="productGrid__list-items">
            {currentPageProducts.map((product) => (
              <Card key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="productGrid__list-empty">
            <div className="productGrid__list-empty-icon">
              <NoProductSelectIcon className="productGrid__list-empty-icon-svg" />
            </div>
            <div className="productGrid__list-empty-text">
              Không có sản phẩm phù hợp
            </div>
          </div>
        )}

        {renderPagination()}
      </div>

      {/* ===== UPDATED FILTER SECTION ===== */}
      <div
        className={`productGrid__filter ${isFilterOpen ? "productGrid__filter--open" : ""
          }`}
      >
        <div className="productGrid__filter-close" onClick={toggleFilter}>
          ✕
        </div>
        <div className="productGrid__filter-header">Danh mục sản phẩm</div>
        <div className="productGrid__filter-list">
          {productTypeFilters.map((filterType, index) => (
            <label
              key={filterType.name}
              className={`productGrid__filter-list-item ${!filterType.isActive ? "disabled" : ""
                }`}
              data-type={filterType.name}
            >
              <input
                className="productGrid__filter-list-item-checkbox"
                title={`Select${index + 1}`}
                type="checkbox"
                checked={currentFilter.type === filterType.name}
                onChange={() =>
                  handleTypeFilter(filterType.name, filterType.isActive)
                }
                disabled={!filterType.isActive}
              />
              <span
                className="productGrid__filter-list-item-text"
                onClick={(e) => {
                  e.preventDefault();
                  handleTypeFilter(filterType.name, filterType.isActive);
                }}
              >
                {filterType.name}
                {!filterType.isActive && (
                  <span className="coming-soon-badge">Sắp ra mắt</span>
                )}
              </span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProductGrid;
