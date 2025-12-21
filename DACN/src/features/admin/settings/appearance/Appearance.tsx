<<<<<<< HEAD
=======
// src/features/admin/settings/appearance/Appearance.tsx
import React, { useState, useEffect } from "react";
import {
  type StoreSettings,
  getStoreSettings,
  updateStoreSettings,
} from "../../../../services/storeSettingsApi";
import "./Appearance.scss";

type TabType = "branding" | "homepage" | "introduction";

interface SlideImage {
  id: string;
  url: string;
  file?: File;
}

interface BannerSlot {
  id: string;
  name: string;
  url: string | null;
  file?: File;
}

const Appearance: React.FC = () => {
  const storeId = localStorage.getItem("storeId") || "";

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<StoreSettings | null>(null);

  // Form state
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>("");
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string>("");
  const [themeColor, setThemeColor] = useState("#0f766e");

  // Load current settings
  useEffect(() => {
    const loadSettings = async () => {
      if (!storeId) {
        alert("Store ID not found");
        setLoading(false);
        return;
      }

      try {
        const data = await getStoreSettings(storeId);
        setSettings(data);
        setThemeColor(data.themeColor);

        // Set existing images as previews
        if (data.logoUrl) {
          setLogoPreview(`${import.meta.env.VITE_API_BASE_URL}${data.logoUrl}`);
        }
        if (data.bannerUrl) {
          setBannerPreview(
            `${import.meta.env.VITE_API_BASE_URL}${data.bannerUrl}`
          );
        }
      } catch (error) {
        console.error("Failed to load settings:", error);
        const err = error as { response?: { data?: { message?: string } } };
        alert(err.response?.data?.message || "Failed to load settings");
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, [storeId]);

  // Handle logo file selection
  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert("Logo file size must be less than 10MB");
        return;
      }
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle banner file selection
  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert("Banner file size must be less than 10MB");
        return;
      }
      setBannerFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setBannerPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const updateData = {
        themeColor,
        logo: logoFile || undefined,
        banner: bannerFile || undefined,
      };

      const updated = await updateStoreSettings(storeId, updateData);
      setSettings(updated);

      // Clear file inputs after successful upload
      setLogoFile(null);
      setBannerFile(null);

      alert("✅ Appearance updated successfully!");
    } catch (error) {
      console.error("Failed to update appearance:", error);
      const err = error as { response?: { data?: { message?: string } } };
      alert(err.response?.data?.message || "Failed to update appearance");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="appearance-page">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="appearance-page">
      {/* Page Header */}
      <div className="page-header">
        <div className="header-content">
          <div className="header-icon">
            <span className="material-symbols-outlined">palette</span>
          </div>
          <div>
            <h1>Shop Appearance</h1>
            <p className="subtitle">
              Customize your shop's branding and visual identity
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="appearance-form">
        <div className="form-grid">
          {/* Left Column - Uploads */}
          <div className="form-column">
            {/* Logo Upload Card */}
            <div className="form-card">
              <div className="card-header">
                <h2>Store Logo</h2>
                <span className="badge">200x200px</span>
              </div>

              <div className="upload-area">
                <div className="preview-box logo-preview">
                  {logoPreview ? (
                    <>
                      <img src={logoPreview} alt="Logo preview" />
                      <div className="preview-overlay">
                        <label htmlFor="logo-upload" className="change-button">
                          <span className="material-symbols-outlined">photo_camera</span> Change Logo
                        </label>
                      </div>
                    </>
                  ) : (
                    <label htmlFor="logo-upload" className="empty-state">
                      <div className="upload-icon">
                        <span className="material-symbols-outlined">add_photo_alternate</span>
                      </div>
                      <p>Upload Logo</p>
                      <span>PNG, JPG up to 10MB</span>
                    </label>
                  )}
                </div>

                <input
                  type="file"
                  id="logo-upload"
                  accept="image/png,image/jpeg,image/jpg,image/gif"
                  onChange={handleLogoChange}
                  className="file-input"
                />

                {logoFile && (
                  <div className="file-info">
                    <span className="material-symbols-outlined file-icon">attach_file</span>
                    <span className="file-name">{logoFile.name}</span>
                    <span className="file-size">
                      {(logoFile.size / 1024 / 1024).toFixed(2)} MB
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Banner Upload Card */}
            <div className="form-card">
              <div className="card-header">
                <h2>Homepage Banner</h2>
                <span className="badge">1920x600px</span>
              </div>

              <div className="upload-area">
                <div className="preview-box banner-preview">
                  {bannerPreview ? (
                    <>
                      <img src={bannerPreview} alt="Banner preview" />
                      <div className="preview-overlay">
                        <label
                          htmlFor="banner-upload"
                          className="change-button"
                        >
                          <span className="material-symbols-outlined">image</span> Change Banner
                        </label>
                      </div>
                    </>
                  ) : (
                    <label htmlFor="banner-upload" className="empty-state">
                      <div className="upload-icon">
                        <span className="material-symbols-outlined">image</span>
                      </div>
                      <p>Upload Banner</p>
                      <span>PNG, JPG up to 10MB</span>
                    </label>
                  )}
                </div>

                <input
                  type="file"
                  id="banner-upload"
                  accept="image/png,image/jpeg,image/jpg,image/gif"
                  onChange={handleBannerChange}
                  className="file-input"
                />

                {bannerFile && (
                  <div className="file-info">
                    <span className="material-symbols-outlined file-icon">attach_file</span>
                    <span className="file-name">{bannerFile.name}</span>
                    <span className="file-size">
                      {(bannerFile.size / 1024 / 1024).toFixed(2)} MB
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Color & Preview */}
          <div className="form-column">
            {/* Theme Color Card */}
            <div className="form-card">
              <div className="card-header">
                <h2>Brand Color</h2>
                <span className="badge-info">Buttons & Links</span>
              </div>

              <div className="color-picker-section">
                <div className="color-picker-wrapper">
                  <input
                    type="color"
                    id="theme-color"
                    value={themeColor}
                    onChange={(e) => setThemeColor(e.target.value)}
                    className="color-input"
                  />
                  <div className="color-display">
                    <div
                      className="color-swatch"
                      style={{ backgroundColor: themeColor }}
                    >
                      <span className="color-value">
                        {themeColor.toUpperCase()}
                      </span>
                    </div>
                    <p className="color-description">
                      This color appears on buttons, links, and accents across
                      your store
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Preview Card */}
            <div className="form-card preview-card">
              <div className="card-header">
                <h2>Live Preview</h2>
                <span className="badge-success">● Real-time</span>
              </div>

              <div className="preview-container">
                <div className="preview-mockup">
                  {/* Mockup Header */}
                  <div
                    className="mockup-header"
                    style={{ borderBottomColor: themeColor }}
                  >
                    <div className="mockup-logo-wrapper">
                      {logoPreview ? (
                        <img
                          src={logoPreview}
                          alt="Logo"
                          className="mockup-logo"
                        />
                      ) : (
                        <div className="mockup-logo-placeholder">Logo</div>
                      )}
                    </div>
                    <span className="mockup-store-name">
                      {settings?.name || "Your Store"}
                    </span>
                  </div>

                  {/* Mockup Body */}
                  <div className="mockup-body">
                    {bannerPreview && (
                      <div className="mockup-banner">
                        <img src={bannerPreview} alt="Banner preview" />
                      </div>
                    )}
                    <div className="mockup-actions">
                      <button
                        type="button"
                        className="mockup-button primary"
                        style={{ backgroundColor: themeColor }}
                      >
                        Shop Now
                      </button>
                      <button
                        type="button"
                        className="mockup-button secondary"
                        style={{ color: themeColor, borderColor: themeColor }}
                      >
                        Learn More
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="form-actions">
          <button type="submit" className="save-button" disabled={saving}>
            {saving ? (
              <>
                <span className="spinner-small"></span>
                Saving Changes...
              </>
            ) : (
              <>
                <span className="material-symbols-outlined">save</span>
                Save Appearance
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Appearance;
>>>>>>> 7befbe0e846bd5c816cce691e2a81d3a2cda8e4e
