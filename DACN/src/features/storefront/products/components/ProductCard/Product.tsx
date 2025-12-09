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
    // Kiểm tra store đã load chưa
    if (!store || !store.id) {
      console.log("⏳ Waiting for store to load...");
      return;
    }

    const storeId = store.id;

    const fetchProducts = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/products?storeId=${storeId}&limit=6`);
        const body = await res.json();

        let data: any[] = [];
        if (Array.isArray(body)) {
          data = body;
        } else if (body && Array.isArray(body.products)) {
          data = body.products;
        }

        // Map API data to ProductData format
        const mappedProducts = data.slice(0, 6).map((p: any) => ({
          id: p.id,
          productType: p.productType || p.category || "",
          productName: p.productName || p.name || "",
          imageUrl: p.imageUrl || p.image || "",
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

        setProducts(mappedProducts);
      } catch (error) {
        console.error("Error fetching products:", error);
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
          ) : (
            products.map((product) => (
              <Card key={product.id} product={product} />
            ))
          )}
        </div>
        <div className="product__content-banner">
          <div className="product__content-banner-info">
            <div className="product__content-banner-header">
              <span className="product__content-banner-name">
                Huawei matebook d15
              </span>
              <span className="product__content-banner-discount">
                Giảm 15% khi mua online
              </span>
            </div>
            <div className="product__content-banner-button">
              <span className="product__content-banner-button-text">
                Shop now{" "}
              </span>
              <RightIcon className="product__content-banner-button-icon" />
            </div>
          </div>
          <div className="product__content-banner-image">
            <img src={banner_product} alt="Banner Product" />
          </div>
          <div className="product__content-banner-circle-1"></div>
          <div className="product__content-banner-circle-2"></div>
        </div>
      </div>
    </div>
  );
};

export default Product;
