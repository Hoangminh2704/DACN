import React, { useState, useEffect } from "react";
import "./PromoSpecial.scss";
import Card from "@shared/components/ui/Card/Card";
import { useStore } from "@shared/contexts/StoreContext"; // Import hook

interface ProductData {
  id: number;
  productType?: string;
  productName?: string;
  imageUrl?: string;
  imageUrls?: string[];
  oldPrice?: number;
  price?: number;
  discount?: string;
  state?: string;
  order?: number;
  type?: string;
  brand?: string;
  size?: string[];
  color?: string[];
  quantity?: number;
  description?: string;
}

const PromoSpecial: React.FC = () => {
  const { store } = useStore(); // Lấy store từ Context
  const [products, setProducts] = useState<ProductData[]>([]);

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
          .map((p: any) => {
            const imageFromUrls =
              p.imageUrls && Array.isArray(p.imageUrls) && p.imageUrls.length
                ? p.imageUrls[0]
                : null;

            return {
              id: Number(p.id ?? p._id ?? 0),
              productType: p.productType || p.category || "",
              productName: p.productName || p.name || p.title || "",
              imageUrl: imageFromUrls || p.imageUrl || p.image || "",
              price: Number(p.price ?? 0) || 0,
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
            } as ProductData;
          })
          .filter((x) => !!x.id);

        setProducts(mapped);
      } catch (error) {
        console.error("Error fetching promo products:", error);
      }
    };

    fetchProducts();
  }, [store]); // Thêm store vào dependency

  const promoProducts = products
    .filter((product) => product.discount)
    .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))
    .slice(0, 4);

  return (
    <div className="promoSpecial">
      <div className="promoSpecial__header">Khuyến mãi đặc biệt</div>
      <div className="promoSpecial__content">
        {promoProducts.length === 0 ? (
          <div>Không có khuyến mãi hiện tại</div>
        ) : (
          promoProducts.map((product) => (
            <Card key={product.id} product={product as any} />
          ))
        )}
      </div>
    </div>
  );
};

export default PromoSpecial;
