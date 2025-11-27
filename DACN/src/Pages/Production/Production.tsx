import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import Header from "../../Component/Header/Header";
// import Slides from "../../Component/Slides/Slides";
import Footer from "../../Component/Footer/Footer";
import Discount from "../../Component/Discount/Discount";
import Role from "../../Component/Role/Role";
import Direction from "../../Component/Direction/Direction";
import BrandSort from "../../Component/BrandSort/BrandSort";
import ProductGrid from "../../Component/ProductGrid/ProductGrid";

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

  const getCurrentFilter = (): FilterOptions => {
    return currentFilter;
  };

  const clearSearch = () => {
    setSearchKeyword("");
    setSearchParams({}); // Remove search param from URL
  };

  return (
    <>
      <Header />

      <Direction directions="Sản phẩm" />

      {searchKeyword && (
        <div className="search-results-banner">
          <p>
            Kết quả tìm kiếm cho: <strong>"{searchKeyword}"</strong>
          </p>
          <button onClick={clearSearch} className="clear-search-btn">
            Xóa tìm kiếm
          </button>
        </div>
      )}

      <BrandSort
        onBrandClick={handleBrandFilter}
        selectedBrand={currentFilter.brand}
      />
      <ProductGrid
        currentFilter={currentFilter}
        onTypeFilter={handleTypeFilter}
        getCurrentFilter={getCurrentFilter}
        searchKeyword={searchKeyword}
      />
      <Discount />
      <Role />
      <Footer />
    </>
  );
}

export default Production;
