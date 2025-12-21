import React, { useEffect, useState } from "react";
import "./Product.scss";
import Card from "@shared/components/ui/Card/Card";
import { useStore } from "@shared/contexts/StoreContext"; // Import hook
import banner_product from "@assets/image/banner_product.png";
import { RightIcon } from "@assets/svg/svg";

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

const Product: React.FC = () => {
  const { store } = useStore(); // Lấy store từ Context
  const [products, setProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        // Try to fetch from API first
        if (store && store.id) {
          const storeId = store.id;
          const res = await fetch(`/api/products?storeId=${storeId}&limit=6`);

          if (res.ok) {
            const body = await res.json();
            let data: ProductData[] = [];

            if (Array.isArray(body)) {
              data = body;
            } else if (body && Array.isArray(body.products)) {
              data = body.products;
            }

            // Map API data to ProductData format
            const mappedProducts = data.slice(0, 6).map((p: ProductData) => ({
              id: p.id,
              productType: p.productType || "",
              productName: p.productName || "",
              imageUrl: p.imageUrl || "",
              price: Number(p.price || 0),
              oldPrice: Number(p.oldPrice || 0),
              discount: p.discount,
              state: p.state || "available",
              order: p.order || 0,
              type: p.type || "",
              brand: p.brand || "",
              size: Array.isArray(p.size) ? p.size : [],
              color: Array.isArray(p.color) ? p.color : [],
              quantity: Number(p.quantity || 0),
              description: p.description || "",
              rating: p.rating || { rate: 0, count: 0 },
            }));

            if (mappedProducts.length > 0) {
              setProducts(mappedProducts);
              return;
            }
          }
        }

        // Fallback to mock data
        console.log("📦 Loading mock data...");
        const mockData = await import("@mocks/Data/products.json");
        const products = Array.isArray(mockData.default)
          ? mockData.default.slice(0, 6)
          : [];
        setProducts(products);
      } catch (error) {
        console.error("❌ Error fetching products:", error);

        // Fallback to mock data on error
        try {
          const mockData = await import("@mocks/Data/products.json");
          const products = Array.isArray(mockData.default)
            ? mockData.default.slice(0, 6)
            : [];
          setProducts(products);
        } catch (mockError) {
          console.error("❌ Error loading mock data:", mockError);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [store]); // Thêm store vào dependency

  return (
    <div className="product">
      <div className="product__header">Sản phẩm mới nhất</div>
      <div className="product__content">
        <div className="product__content-list">
          {loading ? (
            <div>Đang tải sản phẩm...</div>
          ) : products.length > 0 ? (
            products.map((product) => (
              <Card key={product.id} product={product} />
            ))
          ) : (
            <div>Không có sản phẩm</div>
          )}
        </div>
        <div className="product__content-banner">
          <div className="product__content-banner-info">
            <div className="product__content-banner-header">
              <span className="product__content-banner-name">
                {store?.verticalBanner?.productName || "Huawei matebook d15"}
              </span>
              <span className="product__content-banner-discount">
                {store?.verticalBanner?.discount || "Giảm 15% khi mua online"}
              </span>
            </div>
            <div className="product__content-banner-button">
              <span className="product__content-banner-button-text">
                {store?.verticalBanner?.ctaText || "Shop now"}{" "}
              </span>
              <RightIcon className="product__content-banner-button-icon" />
            </div>
          </div>
          <div className="product__content-banner-image">
            <img
              src={store?.verticalBanner?.imageUrl || banner_product}
              alt="Banner Product"
            />
          </div>
          <div className="product__content-banner-circle-1"></div>
          <div className="product__content-banner-circle-2"></div>
        </div>
      </div>
    </div>
  );
};

export default Product;
