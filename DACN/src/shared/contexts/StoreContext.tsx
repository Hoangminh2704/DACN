/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";

interface Store {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  bannerUrl: string | null;
  description: string | null;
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
      if (
        location.pathname.startsWith("/admin") ||
        location.pathname.startsWith("/auth")
      ) {
        setLoading(false);
        return;
      }
      // 1. Phân tích URL
      const parts = location.pathname.split("/");
      const currentSlugInUrl = parts[1] === "shop" ? parts[2] : null;

      // Skip fetch nếu đang ở cùng shop
      if (store && store.slug === currentSlugInUrl) {
        console.log("✅ Store đã load, skip fetch:", store.slug);
        return;
      }

      try {
        setLoading(true);
        const targetSlug = currentSlugInUrl || "bk-smart-home"; // Fallback

        console.log("🔄 Fetching store info for:", targetSlug);

        // 1. Gọi API lấy thông tin Shop
        const response = await axios.get(
          `http://localhost:4000/api/store/${targetSlug}`
        );
        const newStoreData = response.data;

        setStore(newStoreData);
        console.log("✅ Đã tải shop:", newStoreData.name);

        // ========================================================
        // 🔥 LOGIC FIX GIỎ HÀNG - XÓA KHI CHUYỂN SHOP
        // ========================================================
        const previousStoreId = localStorage.getItem("current_store_id");

        // Nếu đã từng vào shop khác, và shop đó KHÁC shop hiện tại
        if (previousStoreId && previousStoreId !== newStoreData.id) {
          console.log("🔄 Phát hiện đổi Shop -> Xóa giỏ hàng cũ!");

          // A. Xóa giỏ hàng
          localStorage.removeItem("shopping_cart");

          // B. Cập nhật lại UI Giỏ hàng (để số lượng trên Header về 0)
          window.dispatchEvent(new Event("storage")); // Báo cho các tab khác
          window.dispatchEvent(new Event("cartUpdated")); // Báo cho component Cart hiện tại
        }

        // C. Lưu lại ID shop hiện tại để lần sau so sánh
        localStorage.setItem("current_store_id", newStoreData.id);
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
