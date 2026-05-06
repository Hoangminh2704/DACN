// src/features/admin/pages/SelectShop/SelectShop.tsx
import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";
import { AuthService } from "@shared/services/authService";
import "./SelectShop.scss";

interface Store {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  description?: string | null;
}

const SelectShop: React.FC = () => {
  const navigate = useNavigate();
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUserStores = async () => {
    try {
      const user = AuthService.getCurrentUser();
      if (!user) {
        navigate("/login");
        return;
      }

      // Fetch stores owned by this user
      const response = await fetch(`/api/stores/user/${user.id}`, {
        headers: AuthService.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch stores");
      }

      const data = await response.json();
      setStores(data);

      // If user has only one store, auto-select it
      if (data.length === 1) {
        handleSelectShop(data[0]);
      }
    } catch (error) {
      console.error("Error fetching stores:", error);
      setError("Failed to load your stores. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserStores();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectShop = (store: Store) => {
    // Save selected shop to localStorage
    AuthService.setAdminShop(store.slug);

    console.log("✅ Shop selected:", store.name);

    // Redirect to admin dashboard
    navigate("/admin");
  };

  const handleCreateNewShop = () => {
    navigate("/register");
  };

  const handleLogout = () => {
    AuthService.logout();
    navigate("/login");
  };

  if (loading) {
    return (
      <div className="select-shop">
        <div className="select-shop__loading">
          <div className="spinner"></div>
          <p>Loading your stores...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="select-shop">
        <div className="select-shop__error">
          <h2>Error</h2>
          <p>{error}</p>
          <button onClick={() => fetchUserStores()}>Try Again</button>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Chọn Cửa Hàng Quản Lý | ShopSphere - Admin</title>
        <meta
          name="description"
          content="Chọn cửa hàng bạn muốn quản lý trên ShopSphere. Truy cập dashboard quản trị để quản lý sản phẩm, đơn hàng và cài đặt."
        />
      </Helmet>
      <div className="select-shop">
        <div className="select-shop__container">
          <div className="select-shop__header">
            <h1>Select Your Store</h1>
            <p>Choose which store you want to manage</p>
          </div>

          {stores.length === 0 ? (
            <div className="select-shop__empty">
              <h2>No stores found</h2>
              <p>
                You don't have any stores yet. Create your first store to get
                started!
              </p>
              <button
                className="btn btn--primary"
                onClick={handleCreateNewShop}
              >
                Create New Store
              </button>
            </div>
          ) : (
            <div className="select-shop__grid">
              {stores.map((store) => (
                <div
                  key={store.id}
                  className="store-card"
                  onClick={() => handleSelectShop(store)}
                >
                  <div className="store-card__logo">
                    {store.logoUrl ? (
                      <img src={store.logoUrl} alt={store.name} />
                    ) : (
                      <div className="store-card__logo-placeholder">
                        {store.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="store-card__info">
                    <h3>{store.name}</h3>
                    {store.description && <p>{store.description}</p>}
                    <span className="store-card__slug">/{store.slug}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="select-shop__actions">
            <button
              className="btn btn--secondary"
              onClick={handleCreateNewShop}
            >
              + Create New Store
            </button>
            <button className="btn btn--text" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default SelectShop;
