import React, { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";
import AdminLoading from "../../../components/AdminLoading/AdminLoading";
import "./MarketplacePage.scss";

interface MarketplaceStore {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  bannerUrl: string | null;
  marketplaceCardBanner?: string | null;
  description: string | null;
  themeColor: string | null;
  createdAt: string;
  _count?: {
    products?: number;
    Category?: number;
  };
}

const MARKETPLACE_API = "http://localhost:4000/api/store/marketplace";

const MarketplacePage: React.FC = () => {
  const navigate = useNavigate();
  const [stores, setStores] = useState<MarketplaceStore[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    document.body.classList.add("no-header-padding");
    return () => {
      document.body.classList.remove("no-header-padding");
    };
  }, []);

  useEffect(() => {
    const loadStores = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(MARKETPLACE_API);
        if (!response.ok) {
          throw new Error("Failed to load marketplace stores");
        }

        const data = await response.json();
        setStores(Array.isArray(data) ? data : data.data || []);
      } catch (err) {
        console.error("Failed to load marketplace stores:", err);
        setError("Không thể tải danh sách shop. Vui lòng thử lại sau.");
      } finally {
        setLoading(false);
      }
    };

    loadStores();
  }, []);

  const filteredStores = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return stores;

    return stores.filter((store) => {
      return (
        store.name.toLowerCase().includes(keyword) ||
        store.slug.toLowerCase().includes(keyword) ||
        (store.description || "").toLowerCase().includes(keyword)
      );
    });
  }, [search, stores]);

  const handleEnterShop = (store: MarketplaceStore) => {
    localStorage.setItem("last_visited_shop_slug", store.slug);
    localStorage.setItem("last_visited_shop_name", store.name);
    navigate(`/shop/${store.slug}/home`);
  };

  return (
    <div className="marketplace-page">
      <Helmet>
        <title>Marketplace</title>
        <meta
          name="description"
          content="Browse shops and enter the store you want to buy from."
        />
      </Helmet>

      <section className="marketplace-hero">
        <div className="marketplace-hero__content">
          <span className="marketplace-hero__eyebrow">Marketplace</span>
          <h1>Chọn shop bạn muốn mua hàng</h1>
          <p>
            Mỗi shop có không gian, sản phẩm, giỏ hàng và luồng thanh toán
            riêng. Chọn một shop để bắt đầu mua sắm.
          </p>
          <div className="marketplace-hero__controls">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm shop theo tên, slug hoặc mô tả..."
            />
            <a href="/register" className="marketplace-hero__cta">
              Trở thành merchant
            </a>
          </div>
        </div>
      </section>

      <section className="marketplace-grid-section">
        {loading ? (
          <AdminLoading message="Đang tải danh sách shop..." />
        ) : error ? (
          <div className="marketplace-state marketplace-state--error">
            <h2>Không thể tải marketplace</h2>
            <p>{error}</p>
            <button onClick={() => window.location.reload()}>Thử lại</button>
          </div>
        ) : filteredStores.length === 0 ? (
          <div className="marketplace-state marketplace-state--empty">
            <h2>Chưa có shop nào phù hợp</h2>
            <p>Thử đổi từ khóa tìm kiếm hoặc quay lại sau.</p>
          </div>
        ) : (
          <div className="marketplace-grid">
            {filteredStores.map((store) => {
              const accent = store.themeColor || "#7e22ce";
              return (
                <article key={store.id} className="marketplace-card">
                  <div
                    className="marketplace-card__banner"
                    style={{
                      background:
                        store.marketplaceCardBanner || store.bannerUrl
                          ? `url(${store.marketplaceCardBanner || store.bannerUrl}) center/cover no-repeat`
                          : `linear-gradient(135deg, ${accent} 0%, #111827 100%)`,
                    }}
                  >
                    <div className="marketplace-card__overlay" />
                    <div className="marketplace-card__avatar">
                      {store.logoUrl ? (
                        <img src={store.logoUrl} alt={store.name} />
                      ) : (
                        <span>{store.name.charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                  </div>

                  <div className="marketplace-card__body">
                    <div className="marketplace-card__meta">
                      <span className="marketplace-card__slug">
                        /{store.slug}
                      </span>
                      <span className="marketplace-card__count">
                        {store._count?.products ?? 0} products
                      </span>
                    </div>
                    <h3>{store.name}</h3>
                    <p>{store.description || "Shop này chưa có mô tả."}</p>
                    <button
                      className="marketplace-card__button"
                      onClick={() => handleEnterShop(store)}
                    >
                      Vào shop
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default MarketplacePage;
