/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";

interface CategoryBanner {
  id: string;
  imageUrl: string;
  header: string;
  content: string;
}

interface VerticalBanner {
  imageUrl: string;
  productName: string;
  discount: string;
  ctaText: string;
}

interface HorizontalBannerItem {
  icon: string;
  title: string;
  description: string;
}

interface CoverFeature {
  icon: string;
  text: string;
}

interface Store {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  bannerUrl: string | null;
  description: string | null;
  heroBanners?: string[];
  faviconUrl?: string | null;
  featuredBanner1?: string | null;
  featuredBanner2?: string | null;
  introCoverUrl?: string | null;
  introHeadline?: string | null;
  introContent?: string | null;
  introCoverFeatures?: CoverFeature[];
  introShopImage?: string | null;
  introShopTitle?: string | null;
  introShopDescription?: string | null;
  introFieldDescription?: string | null;
  introFieldItems?: Array<{ icon: string; text: string }>;
  introProcessDescription?: string | null;
  introSlidesDescription?: string | null;
  introSlides?: Array<{ image: string; title: string; subtitle: string }>;
  categoryBanners?: CategoryBanner[];
  verticalBanner?: VerticalBanner;
  discountBanner?: string | null;
  horizontalBanner?: HorizontalBannerItem[];
  phone?: string | null;
  email?: string | null;
  address?: string | null;
}

interface StoreContextType {
  store: Store | null;
  loading: boolean;
}

const StoreContext = createContext<StoreContextType>({
  store: null,
  loading: true,
});

export const useStore = () => useContext(StoreContext);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [store, setStore] = useState<Store | null>(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  useEffect(() => {
    const fetchStoreInfo = async () => {
      console.log("🔍 [StoreContext] Current pathname:", location.pathname);

      // --- 🔥 FIX: Chặn StoreContext chạy ở Landing Page & Admin ---
      // Nếu đang ở Landing Page (/) HOẶC trang Admin HOẶC trang Auth
      // Thì KHÔNG fetch shop mặc định nữa.
      if (
        location.pathname === "/" ||
        location.pathname === "/marketplace" ||
        location.pathname.startsWith("/admin") ||
        location.pathname.startsWith("/auth")
      ) {
        console.log(
          "🚫 [StoreContext] Skipping store fetch for:",
          location.pathname
        );
        console.log("📌 [StoreContext] Clearing store state");
        setStore(null); // Xóa thông tin shop cũ để tránh nhầm
        setLoading(false);
        return;
      }
      // ------------------------------------------------------------

      // 1. Phân tích URL
      const parts = location.pathname.split("/");
      const currentSlugInUrl = parts[1] === "shop" ? parts[2] : null;

      console.log(
        "🏪 [StoreContext] Current shop in URL:",
        currentSlugInUrl || "none"
      );
      console.log(
        "📦 [StoreContext] Current loaded store:",
        store?.slug || "none"
      );

      // Skip fetch nếu đang ở cùng shop
      if (store && store.slug === currentSlugInUrl) {
        console.log(
          "✅ [StoreContext] Store already loaded, skip fetch:",
          store.slug
        );
        return;
      }

      try {
        setLoading(true);

        // Try to get slug from localStorage if not in URL
        const storedSlug = localStorage.getItem("last_visited_shop_slug");
        const targetSlug = currentSlugInUrl || storedSlug || "bk-smart-home"; // Fallback chain

        console.log("🔄 [StoreContext] Fetching store info for:", targetSlug);
        console.log("  - From URL:", currentSlugInUrl || "none");
        console.log("  - From localStorage:", storedSlug || "none");
        console.log("  - Final target:", targetSlug);

        // 1. Gọi API lấy thông tin Shop
        const response = await axios.get(
          `http://localhost:4000/api/store/${targetSlug}`
        );
        const newStoreData = response.data;

        setStore(newStoreData);
        console.log(
          "✅ [StoreContext] Successfully loaded shop:",
          newStoreData.name,
          `(ID: ${newStoreData.id})`
        );
        console.log("🏪 [StoreContext] Shop details:", {
          name: newStoreData.name,
          slug: newStoreData.slug,
          id: newStoreData.id,
        });

        // ========================================================
        // 🔥 LOGIC FIX GIỎ HÀNG - XÓA KHI CHUYỂN SHOP
        // ========================================================
        const previousStoreId = localStorage.getItem("current_store_id");

        // Nếu đã từng vào shop khác, và shop đó KHÁC shop hiện tại
        if (previousStoreId && previousStoreId !== newStoreData.id) {
          console.log(
            "🔄 [StoreContext] Detected shop change -> Clearing old cart!"
          );
          console.log("   Previous shop ID:", previousStoreId);
          console.log("   New shop ID:", newStoreData.id);

          // A. Xóa giỏ hàng
          localStorage.removeItem("shopping_cart");

          // B. Cập nhật lại UI Giỏ hàng (để số lượng trên Header về 0)
          window.dispatchEvent(new Event("storage")); // Báo cho các tab khác
          window.dispatchEvent(new Event("cartUpdated")); // Báo cho component Cart hiện tại
        }

        // C. Lưu lại ID shop hiện tại để lần sau so sánh
        localStorage.setItem("current_store_id", newStoreData.id);

        // D. Lưu slug và tên shop để có thể quay lại sau
        localStorage.setItem("last_visited_shop_slug", newStoreData.slug);
        localStorage.setItem("last_visited_shop_name", newStoreData.name);
        // ========================================================
      } catch (error) {
        console.error("❌ Lỗi tải shop:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStoreInfo();
  }, [location.pathname]); // Chạy lại khi đổi URL

  return (
    <StoreContext.Provider value={{ store, loading }}>
      {children}
    </StoreContext.Provider>
  );
};
