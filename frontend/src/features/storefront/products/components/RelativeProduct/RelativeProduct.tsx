import React, { useState, useEffect } from "react";
import "./RelativeProduct.scss";
import { LeftIcon, RightIcon } from "@assets/svg/svg";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation } from "swiper/modules";
import { useStore } from "@shared/contexts/StoreContext";
import Card from "@shared/components/ui/Card/Card";

// Full interface matching what Card.tsx expects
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
  description?: string;
  brand: string;
  size: string[];
  color: string[];
  quantity: number;
  rating?: {
    rate: number;
    count: number;
  };
  // API extra fields (may be present in /recommend response)
  category?: string;
  variants?: Array<{ tier1?: string; tier2?: string }>;
  stockStatus?: string;
}

interface RelativeProductProps {
  currentProductId?: number;
  currentProductType?: string;
}

/** Map API product fields to the Card interface */
function normalizeProduct(raw: any): ProductData {
  const variants = raw.variants ?? [];

  // Extract unique sizes/colors from variants (tier1 = size, tier2 = color convention)
  const sizes = [...new Set(variants.map((v: any) => v.tier1).filter(Boolean))];
  const colors = [...new Set(variants.map((v: any) => v.tier2).filter(Boolean))];
  const discountStr = raw.discount ?? null;
  const oldP = Number(raw.oldPrice ?? raw.oldPrice ?? 0);
  const newP = Number(raw.price ?? 0);
  const computedDiscount =
    !discountStr && oldP > newP && newP > 0
      ? `${Math.round(((oldP - newP) / oldP) * 100)}%`
      : discountStr;

  return {
    id: Number(raw.id),
    productType: raw.productType ?? raw.category ?? "",
    productName: raw.productName ?? raw.name ?? "",
    imageUrl: raw.imageUrl ?? raw.image_url ?? "",
    oldPrice: oldP,
    price: newP,
    state: raw.state ?? raw.stockStatus ?? "IN_STOCK",
    discount: computedDiscount,
    order: raw.order ?? 0,
    type: raw.type ?? raw.category ?? "",
    description: raw.description ?? "",
    brand: raw.brand ?? "",
    size: Array.isArray(raw.size) ? raw.size : sizes,
    color: Array.isArray(raw.color) ? raw.color : colors,
    quantity: Number(raw.quantity ?? 0),
    rating: raw.rating,
  };
}

const RelativeProduct: React.FC<RelativeProductProps> = ({
  currentProductId,
}) => {
  const { store } = useStore();
  const [products, setProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!currentProductId || !store?.id) return;

    setLoading(true);
    fetch(`/api/products/recommend/${currentProductId}?storeId=${store.id}`)
      .then((res) => {
        if (!res.ok) throw new Error("fetch failed");
        return res.json();
      })
      .then((data: any[]) => {
        const normalized = (Array.isArray(data) ? data : [])
          .map(normalizeProduct)
          .filter((p) => p.id !== currentProductId && p.productName);
        setProducts(normalized);
      })
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [currentProductId, store?.id]);

  if (loading) {
    return (
      <div className="Relative">
        <div className="Relative__header">Sản phẩm liên quan</div>
        <div
          className="Relative__content"
          style={{ minHeight: 300 }}
        >
          <div
            style={{
              textAlign: "center",
              color: "#999",
              lineHeight: "300px",
            }}
          >
            Đang tải sản phẩm liên quan...
          </div>
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <div className="Relative">
      <div className="Relative__header">Sản phẩm liên quan</div>
      <div className="Relative__content">
        <div className="Relative__content-back">
          <LeftIcon className="Relative__content-back-icon" />
        </div>
        <div className="Relative__content-center">
          <Swiper
            modules={[Navigation]}
            spaceBetween={20}
            slidesPerView={4}
            loop={products.length >= 4}
            className="RelativeSwiper"
            navigation={{
              prevEl: ".Relative__content-back-icon",
              nextEl: ".Relative__content-forward-icon",
            }}
            breakpoints={{
              320: { slidesPerView: 2, spaceBetween: 12 },
              640: { slidesPerView: 3, spaceBetween: 16 },
              1024: { slidesPerView: 4, spaceBetween: 20 },
            }}
          >
            {products.map((product) => (
              <SwiperSlide key={product.id}>
                <Card product={product} />
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
        <div className="Relative__content-forward">
          <RightIcon className="Relative__content-forward-icon" />
        </div>
      </div>
    </div>
  );
};

export default RelativeProduct;
