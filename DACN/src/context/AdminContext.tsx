// src/context/AdminContext.tsx
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";

interface AdminStore {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  description?: string | null;
}

interface AdminContextType {
  shop: AdminStore | null;
  loading: boolean;
  refreshShop: () => Promise<void>;
}

const AdminContext = createContext<AdminContextType>({
  shop: null,
  loading: true,
  refreshShop: async () => {},
});

export const useAdmin = () => useContext(AdminContext);

export const AdminProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [shop, setShop] = useState<AdminStore | null>(null);
  const [loading, setLoading] = useState(true);
  const hasFetched = useRef(false); // Thêm flag để tránh fetch 2 lần

  const fetchAdminShop = async () => {
    try {
      const shopSlug = localStorage.getItem("admin_shop_slug");

      if (!shopSlug) {
        console.warn("⚠️ No admin shop slug found in localStorage");
        setLoading(false);
        return;
      }

      console.log("🔄 Fetching admin shop:", shopSlug);

      const response = await fetch(
        `http://localhost:4000/api/store/${shopSlug}`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch admin shop");
      }

      const storeData = await response.json();
      setShop(storeData);
      console.log("✅ Admin shop loaded:", storeData.name);
      hasFetched.current = true; // Đánh dấu đã fetch
    } catch (error) {
      console.error("❌ Error loading admin shop:", error);
    } finally {
      setLoading(false);
    }
  };

  const refreshShop = async () => {
    setLoading(true);
    await fetchAdminShop();
  };

  useEffect(() => {
    // Tránh fetch 2 lần do React 18 StrictMode
    if (hasFetched.current) {
      console.log("⏭️ AdminContext: Already fetched, skipping...");
      return;
    }

    fetchAdminShop();
  }, []);

  return (
    <AdminContext.Provider value={{ shop, loading, refreshShop }}>
      {children}
    </AdminContext.Provider>
  );
};
