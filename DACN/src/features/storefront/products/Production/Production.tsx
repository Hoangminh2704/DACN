import { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { useSearchParams } from "react-router-dom";
import Header from "@shared/components/layout/Header/Header";
import Footer from "@shared/components/layout/Footer/Footer";
import Discount from "@shared/components/ui/Discount/Discount";
import Role from "@shared/components/ui/Role/Role";
import Direction from "@shared/components/layout/Direction/Direction";
// import BrandSort from "../components/BrandSort/BrandSort";
import ProductGrid from "../components/ProductGrid/ProductGrid";
import "./Production.scss";

interface FilterOptions {
  type: string;
  brand: string;
}

function Production() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [currentFilter, setCurrentFilter] = useState<FilterOptions>({
    type: "",
    brand: "",
  });
  const [searchKeyword, setSearchKeyword] = useState<string>("");

  // Get search keyword and type filter from URL on mount/change
  useEffect(() => {
    const search = searchParams.get("search");
    const type = searchParams.get("type");

    if (search) {
      setSearchKeyword(search);
    }

    if (type) {
      setCurrentFilter((prev) => ({
        ...prev,
        type: type,
      }));
    }
  }, [searchParams]);

  const handleBrandFilter = (selectedBrand: string) => {
    setCurrentFilter((prev) => ({
      ...prev,
      brand: prev.brand === selectedBrand ? "" : selectedBrand,
    }));
  };

  const handleTypeFilter = (selectedType: string) => {
    setCurrentFilter((prev) => ({
      ...prev,
      type: prev.type === selectedType ? "" : selectedType,
    }));
  };

  const clearSearch = () => {
    setSearchKeyword("");
    setSearchParams({});
  };

  return (
    <>
      <Helmet>
        <title>Sản Phẩm | ShopSphere - Khám phá sản phẩm</title>
        <meta name="description" content="Xem toàn bộ sản phẩm, tìm kiếm theo danh mục và thương hiệu. Nhiều ưu đãi và khuyến mãi hấp dẫn tại ShopSphere." />
      </Helmet>
      <Header />
      <Direction directions="Sản phẩm" />

      {/* <BrandSort
        onBrandClick={handleBrandFilter}
        selectedBrand={currentFilter.brand}
      /> */}

      {searchKeyword && (
        <div className="search-results-banner">
          <div className="search-results-content">
            <p className="search-text">
              Kết quả tìm kiếm cho: <strong>"{searchKeyword}"</strong>
            </p>
            <button onClick={clearSearch} className="clear-search-btn">
              <span className="material-icons-outlined">close</span>
              Xóa tìm kiếm
            </button>
          </div>
        </div>
      )}

      <ProductGrid
        key={`${currentFilter.type}-${currentFilter.brand}-${searchKeyword}`}
        currentFilter={currentFilter}
        onTypeFilter={handleTypeFilter}
        searchKeyword={searchKeyword}
      />
      <Discount />
      <Role />
      <Footer />
    </>
);
}

export default Production;
