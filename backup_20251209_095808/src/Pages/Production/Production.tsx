import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import Header from "../../Component/Header/Header";
import Footer from "../../Component/Footer/Footer";
import Discount from "../../Component/Discount/Discount";
import Role from "../../Component/Role/Role";
import Direction from "../../Component/Direction/Direction";
import BrandSort from "../../Component/BrandSort/BrandSort";
import ProductGrid from "../../Component/ProductGrid/ProductGrid";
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

  // Get search keyword from URL on mount
  useEffect(() => {
    const search = searchParams.get("search");
    if (search) {
      setSearchKeyword(search);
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
      <Header />
      <Direction directions="Sản phẩm" />

      <BrandSort
        onBrandClick={handleBrandFilter}
        selectedBrand={currentFilter.brand}
      />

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
