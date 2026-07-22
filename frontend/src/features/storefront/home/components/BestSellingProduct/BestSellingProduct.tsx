import React, { useEffect, useState } from "react";
import "./BestSellingProduct.scss";
import Card from "@shared/components/ui/Card/Card";
import { useStore } from "@shared/contexts/StoreContext"; // Import hook

interface ProductData {
  id: number;
  productType: string;
  productName: string;
  imageUrl: string;
  oldPrice: number;
  price: number;
  state: string;
  discount?: string;
  order: number;
  type: string;
  brand: string;
  size: string[];
  color: string[];
  quantity: number;
  description?: string;
  rating?: { rate: number; count: number };
}

const BestSellingProduct: React.FC = () => {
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
        const res = await fetch(
          `/api/products?storeId=${storeId}&limit=6&sort=bestselling`
        );
        const body = await res.json();

        let data: any[] = [];
        if (Array.isArray(body)) {
          data = body;
        } else if (body && Array.isArray(body.products)) {
          data = body.products;
        }

        // Map data tương tự Product.tsx, robust casting + fallbacks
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
          .filter((x) => !!x.id); // remove items without id

        setProducts(mappedProducts);
      } catch (error) {
        console.error("Error fetching best selling products:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [store]); // Thêm store vào dependency

  return (
    <div className="bestSelling">
      <div className="bestSelling__header">Sản phẩm bán chạy</div>
      <div className="bestSelling__content">
        {loading ? (
          <div>Đang tải sản phẩm...</div>
        ) : (
          products.map((product) => (
            <div key={product.id} className="bestSelling__small-card">
              <Card product={product} />
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default BestSellingProduct;
