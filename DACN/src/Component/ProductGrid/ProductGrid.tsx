import React, { useState, useEffect } from "react";
import "./ProductGrid.scss";
import Card from "../Card/Card";
import {
  Sort,
  ArrowLeftPagination,
  ArrowRightPagination,
  NoProductSelectIcon,
} from "../../assets/svg/svg";
import { smartSearch } from "../../Utils/semanticSearch";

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
  const [products, setProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [searchType, setSearchType] = useState<"keyword" | "semantic">(
    "keyword"
  );
  const productsPerPage = window.innerWidth >= 1280 ? 9 : 6;

  const productTypeFilters = [
    "Cổng tự động",
    "Khóa cửa thông minh",
    "Công tắc thông minh",
    "Đèn LED tự động",
    "Bộ điều khiển trung tâm",
    "Cảm biến",
    "Sensor",
    "Bộ điều khiển hồng ngoại",
    "Rèm cửa thông minh",
    "Ổ cắm thông minh",
  ];

  // Fetch products from API
  useEffect(() => {
    let mounted = true;
    const controller = new AbortController();

    const fetchProducts = async () => {
      setLoading(true);
      setError(null);

      try {
        let mappedProducts: ProductData[] = [];
        let total = 0;
        let usedSearchType: "keyword" | "semantic" = "keyword";

        // Nếu có search keyword → dùng SMART SEARCH
        if (searchKeyword && searchKeyword.trim()) {
          console.log("🔍 Using SMART SEARCH (keyword → AI fallback)");

          const smartResult = await smartSearch(searchKeyword, 50);

          usedSearchType = smartResult.searchType;

          if (smartResult.products.length > 0) {
            mappedProducts = smartResult.products.map((p: any) => ({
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
              color: Array.isArray(p.color)
                ? p.color
                : p.color
                ? [p.color]
                : [],
              quantity: Number(p.quantity || 0),
              description: p.description || "",
              rating: p.rating || { rate: 0, count: 0 },
            }));

            total = smartResult.total;
          }
        } else {
          // Không có search → fetch bình thường với filter
          console.log("🔍 Normal fetch with filters");

          const params = new URLSearchParams({
            page: currentPage.toString(),
            limit: productsPerPage.toString(),
          });

          if (currentFilter.type) {
            params.append("type", currentFilter.type);
          }
          if (currentFilter.brand) {
            params.append("brand", currentFilter.brand);
          }

          const apiUrl = `/api/products?${params.toString()}`;
          const res = await fetch(apiUrl, { signal: controller.signal });

          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const body = await res.json();

          if (!mounted) return;

          let data: any[] = [];
          if (Array.isArray(body)) {
            data = body;
            total = body.length;
          } else if (body && Array.isArray(body.products)) {
            data = body.products;
            total = body.total || data.length;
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

        setProducts(mappedProducts);
        setTotalProducts(total);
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
  }, [currentPage, currentFilter, productsPerPage, searchKeyword]);

  // Reset to page 1 when filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [currentFilter, searchKeyword]);

  const toggleFilter = () => {
    setIsFilterOpen(!isFilterOpen);
  };

  const handleTypeFilter = (selectedType: string) => {
    const newType = currentFilter.type === selectedType ? "" : selectedType;
    onTypeFilter(newType);
  };

  const totalPages = Math.max(1, Math.ceil(totalProducts / productsPerPage));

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
          if (page === "...") {
            return (
              <span key={`ellipsis-${index}`} className="pagination__ellipsis">
                ...
              </span>
            );
          }
          return (
            <button
              key={page}
              className={`pagination__button ${
                currentPage === page ? "pagination__button--active" : ""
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
          disabled={currentPage >= totalPages}
          title="Next Page"
        >
          <ArrowRightPagination className="pagination__icon" />
        </button>
      </div>
    );
  };

  const startIndex = (currentPage - 1) * productsPerPage;
  const endIndex = Math.min(startIndex + productsPerPage, totalProducts);

  return (
    <div className="productGrid">
      <div
        className={`productGrid__overlay ${
          isFilterOpen ? "productGrid__overlay--open" : ""
        }`}
        onClick={toggleFilter}
      ></div>

      <div className="productGrid__list">
        <div className="productGrid__list-header">
          <div className="productGrid__list-header-text">
            {searchKeyword &&
              searchType === "semantic" &&
              "🤖 AI Search Results"}
            {searchKeyword && searchType === "keyword" && "🔍 Search Results"}
            {!searchKeyword && "Tất cả sản phẩm"}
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
        ) : products.length > 0 ? (
          <div className="productGrid__list-items">
            {products.map((product) => (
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

      <div
        className={`productGrid__filter ${
          isFilterOpen ? "productGrid__filter--open" : ""
        }`}
      >
        <div className="productGrid__filter-close" onClick={toggleFilter}>
          ✕
        </div>
        <div className="productGrid__filter-header">Loại sản phẩm</div>
        <div className="productGrid__filter-list">
          {productTypeFilters.map((filterType, index) => (
            <label
              key={filterType}
              className="productGrid__filter-list-item"
              data-type={filterType}
            >
              <input
                className="productGrid__filter-list-item-checkbox"
                title={`Select${index + 1}`}
                type="checkbox"
                checked={currentFilter.type === filterType}
                onChange={() => handleTypeFilter(filterType)}
              />
              <span
                className="productGrid__filter-list-item-text"
                onClick={(e) => {
                  e.preventDefault();
                  handleTypeFilter(filterType);
                }}
              >
                {filterType}
              </span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ProductGrid;
