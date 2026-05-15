import React, { useEffect, useState } from "react";
import "./Product.scss";
import Card from "@shared/components/ui/Card/Card";
import { useStore } from "@shared/contexts/StoreContext";
import banner_product from "@assets/image/banner_product.png";
import { getRecommendations } from "@shared/services/recommendationApi";
import { AuthService } from "@shared/services/authService";
import { getMyOrders } from "../../../../services/orderApi";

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

/**
 * Maps either RAG product format (chatbot_backend) or API product format (Node backend)
 * into the internal ProductData shape used by the Card component.
 */
function mapProduct(p: any): ProductData {
  const imageFromUrls =
    p.imageUrls && Array.isArray(p.imageUrls) && p.imageUrls[0]
      ? p.imageUrls[0]
      : null;
  return {
    id: Number(p.id ?? p._id ?? 0),
    productType: p.productType || p.category || "",
    productName: p.productName || p.name || p.title || "",
    imageUrl: imageFromUrls || p.imageUrl || p.image || "",
    price: Number(p.price ?? p.priceV2 ?? 0) || 0,
    oldPrice: Number(p.oldPrice ?? 0) || 0,
    discount: p.discount,
    state:
      p.state || (Number(p.quantity ?? p.qty ?? 0) > 0 ? "available" : "sold"),
    order: Number(p.order ?? 0) || 0,
    type: p.type || p.productType || "",
    brand: p.brand || "",
    size: Array.isArray(p.size) ? p.size : p.size ? [p.size] : [],
    color: Array.isArray(p.color) ? p.color : p.color ? [p.color] : [],
    quantity: Number(p.quantity ?? p.qty ?? 0) || 0,
    description: p.description || "",
    rating: p.rating || { rate: 0, count: 0 },
  };
}

const Product: React.FC = () => {
  const { store } = useStore();
  const [products, setProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(false);
  const [isPersonalized, setIsPersonalized] = useState(false);

  const verticalBannerUrl = store?.verticalBanner?.imageUrl || "";

  useEffect(() => {
    if (!store || !store.id) return;

    const storeId = store.id;

    const fetchSectionProducts = async () => {
      setLoading(true);
      setIsPersonalized(false);

      try {
        const user = AuthService.getCurrentUser();
        const userId = user?.id;
        let recentKeywords: string[] = [];

        try {
          const orderResponse = await getMyOrders();
          if (orderResponse?.success && Array.isArray(orderResponse.orders)) {
            const completedOrders = orderResponse.orders.filter(
              (order) =>
                order.storeId === storeId && order.status === "COMPLETED",
            );
            const latestOrder = completedOrders.sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime(),
            )[0];

            if (latestOrder?.items?.length) {
              recentKeywords = latestOrder.items
                .map((item) => item.productName)
                .filter((name): name is string => Boolean(name));
            }
          }
        } catch (orderError) {
          console.warn("[Product] Order history unavailable:", orderError);
        }
        const profile = {
          occupation:
            (user as { occupation?: string } | null)?.occupation || "",
          interests: (user as { interests?: string } | null)?.interests || "",
          recentKeywords,
        };

        // ── Single call: chatbot_backend handles profile fetch + LoRA + RAG + fallback ──
        const recResponse = await getRecommendations(storeId, userId, profile);

        const recProducts = recResponse?.products;
        if (recProducts && recProducts.length > 0) {
          const mapped = recProducts.map(mapProduct).filter((x) => !!x.id);
          setProducts(mapped.slice(0, 6));
          setIsPersonalized(recResponse.isPersonalized === true);
        } else {
          // Should not happen — chatbot_backend always returns newest products as fallback
          setProducts([]);
        }
      } catch (error) {
        console.error("[Product] fetch error:", error);
        setProducts([]);
        setIsPersonalized(false);
      } finally {
        setLoading(false);
      }
    };

    fetchSectionProducts();
  }, [store]);

  return (
    <div className="product">
      <div className="product__header">
        {isPersonalized ? "Gợi ý dành cho bạn" : "Sản phẩm mới nhất"}
      </div>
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
