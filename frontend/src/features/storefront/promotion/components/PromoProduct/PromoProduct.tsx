import React, { useState, useEffect } from "react";
import "./PromoProduct.scss";
import Card from "@shared/components/ui/Card/Card";
import { useStore } from "@shared/contexts/StoreContext"; // Import hook
import banner_product from "@assets/image/banner_product.png";
import { RightIcon } from "@assets/svg/svg";
import {
  ArrowLeftPagination,
  ArrowRightPagination,
} from "@assets/svg/svg";

interface ProductData {
  id: number;
  productType: string;
  productName: string;
  imageUrl: string;
  oldPrice: number;
  price: number;
  discount?: string;
  state: string;
  order: number;
  type: string;
  brand: string;
}
const PromoProduct: React.FC = () => {
  const { store } = useStore(); // Lấy store từ Context
  const [products, setProducts] = useState<ProductData[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = () => {
    if (window.innerWidth >= 1280) {
      return 9;
    } else {
      return 6;
    }
  };

  useEffect(() => {
    // Kiểm tra store đã load chưa
    if (!store || !store.id) {
      console.log("⏳ Waiting for store to load...");
      return;
    }

    const storeId = store.id;

    const fetchProducts = async () => {
      try {
        const res = await fetch(`/api/products?storeId=${storeId}&limit=10000`);
        const body = await res.json();

        let data: any[] = [];
        if (Array.isArray(body)) data = body;
        else if (body && Array.isArray(body.products)) data = body.products;

        const mapped: ProductData[] = data
          .map((p: any) => ({
            id: Number(p.id ?? p._id ?? 0),
            productType: p.productType || p.category || "",
            productName: p.productName || p.name || "",
            imageUrl:
              (p.imageUrls && Array.isArray(p.imageUrls) && p.imageUrls[0]) ||
              p.imageUrl ||
              p.image ||
              "",
            oldPrice: Number(p.oldPrice ?? 0) || 0,
            price: Number(p.price ?? 0) || 0,
            discount: p.discount,
            state:
              p.state || (Number(p.quantity ?? 0) > 0 ? "available" : "sold"),
            order: Number(p.order ?? 0) || 0,
            type: p.type || p.productType || "",
            brand: p.brand || "",
          }))
          .filter((x) => !!x.id);

        setProducts(mapped);
      } catch (error) {
        console.error(error);
      }
    };

    fetchProducts();
  }, [store]); // Thêm store vào dependency
  const filterPromoProducts = products.filter((product) => product.discount);
  const totalPages = Math.ceil(filterPromoProducts.length / productsPerPage());
  const startIndex = (currentPage - 1) * productsPerPage();
  const endIndex = startIndex + productsPerPage();
  const displayedProducts = filterPromoProducts.slice(startIndex, endIndex);
  const promoProducts = displayedProducts.slice(0, 9);

  const handlePageChange = (page: number) => {
    const maxPages = Math.max(totalPages, 1);
    if (page >= 1 && page <= maxPages) {
      setCurrentPage(page);
      window.scrollTo({ top: 1000, behavior: "smooth" });
    }
  };
  const renderPagination = () => {
    const paginationTotalPages = Math.max(totalPages, 1);
    const pages = [];
    for (let i = 1; i <= paginationTotalPages; i++) {
      pages.push(
        <button
          key={i}
          className={`pagination__button ${
            currentPage === i ? "pagination__button--active" : ""
          }`}
          onClick={() => handlePageChange(i)}
        >
          {i}
        </button>
      );
    }

    return (
      <div className="pagination">
        <button
          className="pagination__button pagination__button--prev"
          onClick={() => handlePageChange(currentPage - 1)}
          title="Previous Page"
        >
          <ArrowLeftPagination className="pagination__icon" />
        </button>
        {pages}
        <button
          className="pagination__button pagination__button--next"
          onClick={() => handlePageChange(currentPage + 1)}
          title="Next Page"
        >
          <ArrowRightPagination className="pagination__icon" />
        </button>
      </div>
    );
  };
  return (
    <div className="promoProduct">
      <div className="promoProduct__header">Sản phẩm khuyến mãi</div>
      <div className="promoProduct__content">
        <div className="promoProduct__content-item">
          <div className="promoProduct__content-item-element">
            {promoProducts.map((product) => (
              <Card key={product.id} product={product as any} />
            ))}
          </div>
          {renderPagination()}
        </div>
        <div className="promoProduct__content-banner">
          <div className="promoProduct__content-banner-info">
            <div className="promoProduct__content-banner-header">
              <span className="promoProduct__content-banner-name">
                Huawei matebook d15
              </span>
              <span className="promoProduct__content-banner-discount">
                Giảm 15% khi mua online
              </span>
            </div>
            <div className="promoProduct__content-banner-button">
              <span className="promoProduct__content-banner-button-text">
                Shop now{" "}
              </span>
              <RightIcon className="promoProduct__content-banner-button-icon" />
            </div>
          </div>
          <div className="promoProduct__content-banner-image">
            <img src={banner_product} alt="Banner Product" />
          </div>
          <div className="promoProduct__content-banner-circle-1"></div>
          <div className="promoProduct__content-banner-circle-2"></div>
        </div>
      </div>
    </div>
  );
};

export default PromoProduct;
