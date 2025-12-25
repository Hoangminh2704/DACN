import React, { useEffect, useState } from "react";
import "./Product.scss";
import Card from "@shared/components/ui/Card/Card";
import { useStore } from "@shared/contexts/StoreContext";
import banner_product from "@assets/image/banner_product.png";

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
  const { store } = useStore();
  const [products, setProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(false);

  // Lấy vertical banner từ store config
  const verticalBannerUrl = store?.verticalBanner?.imageUrl || "";

  useEffect(() => {
    if (!store || !store.id) {
      console.log("⏳ Waiting for store to load...");
      return;
    }

    const storeId = store.id;

    const fetchProducts = async () => {
      setLoading(true);
      try {
        const url = `/api/products?storeId=${storeId}&limit=6&sort=newest`;
        console.log("🔍 Fetching newest products from:", url);

        const res = await fetch(url);
        const body = await res.json();

        console.log("📦 Response data:", body);

        let data: any[] = [];
        if (Array.isArray(body)) {
          data = body;
        } else if (body && Array.isArray(body.products)) {
          data = body.products;
        }

        console.log(
          "✅ Products found for storeId:",
          storeId,
          "- Count:",
          data.length
        );

        const mappedProducts = data
          .slice(0, 6)
          .map((p: any) => {
            const imageFromUrls =
              (p.imageUrls && Array.isArray(p.imageUrls) && p.imageUrls[0]) ||
              null;

            return {
              id: Number(p.id ?? p._id ?? 0),
              productType: p.productType || p.category || "",
              productName: p.productName || p.name || p.title || "",
              imageUrl: imageFromUrls || p.imageUrl || p.image || "",
              price: Number(p.price ?? p.priceV2 ?? 0) || 0,
              oldPrice: Number(p.oldPrice ?? 0) || 0,
              discount: p.discount,
              state:
                p.state ||
                (Number(p.quantity ?? p.qty ?? 0) > 0 ? "available" : "sold"),
              order: Number(p.order ?? 0) || 0,
              type: p.type || p.productType || "",
              brand: p.brand || "",
              size: Array.isArray(p.size) ? p.size : p.size ? [p.size] : [],
              color: Array.isArray(p.color)
                ? p.color
                : p.color
                ? [p.color]
                : [],
              quantity: Number(p.quantity ?? p.qty ?? 0) || 0,
              description: p.description || "",
              rating: p.rating || { rate: 0, count: 0 },
            };
          })
          .filter((x) => !!x.id);

        console.log("🎯 Final mapped products:", mappedProducts.length);
        setProducts(mappedProducts);
      } catch (error) {
        console.error("❌ Error fetching products:", error);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [store]);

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
        {/* Vertical Sidebar Banner - ảnh chiếm toàn bộ banner */}
        <div
          className="product__content-banner"
          style={{
            backgroundImage: `url(${verticalBannerUrl || banner_product})`,
          }}
        />
      </div>
    </div>
  );
};

export default Product;
