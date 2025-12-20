// src/features/admin/settings/appearance/Appearance.tsx
import React, { useState, useEffect } from "react";
import {
  getStoreSettings,
  updateStoreSettings,
} from "../../../../services/storeSettingsApi";
import "./AppearanceNew.scss";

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

  // Tab state
  const [activeTab, setActiveTab] = useState<TabType>("branding");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Tab 1: Branding
  const [shopName, setShopName] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>("");
  const [faviconPreview, setFaviconPreview] = useState<string>("");

  // Tab 2: Homepage
  const [heroSlides, setHeroSlides] = useState<SlideImage[]>([]);
  const [bannerLeft, setBannerLeft] = useState<BannerSlot>({
    id: "banner-left",
    name: "Left Banner (Vertical)",
    url: null,
  });
  const [bannerRight, setBannerRight] = useState<BannerSlot>({
    id: "banner-right",
    name: "Right Banner (Horizontal)",
    url: null,
  });

  // Tab 3: Introduction
  const [introImage, setIntroImage] = useState<string>("");
  const [introImageFile, setIntroImageFile] = useState<File | null>(null);
  const [introHeadline, setIntroHeadline] = useState("");
  const [introContent, setIntroContent] = useState("");

  // Load settings
  useEffect(() => {
    const loadSettings = async () => {
      if (!storeId) {
        alert("Store ID not found");
        setLoading(false);
        return;
      }

      try {
        const data = await getStoreSettings(storeId);
        setShopName(data.name || "");

        if (data.logoUrl) {
          setLogoPreview(`${import.meta.env.VITE_API_BASE_URL}${data.logoUrl}`);
        }
        if (data.bannerUrl) {
          setIntroImage(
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

  // Image handlers
  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert("Logo file size must be less than 10MB");
        return;
      }
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setLogoPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleFaviconChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("Favicon file size must be less than 5MB");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => setFaviconPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleIntroImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert("Image file size must be less than 10MB");
        return;
      }
      setIntroImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setIntroImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const addHeroSlide = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setHeroSlides([
            ...heroSlides,
            {
              id: `slide-${Date.now()}`,
              url: reader.result as string,
              file,
            },
          ]);
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  const removeHeroSlide = (id: string) => {
    setHeroSlides(heroSlides.filter((slide) => slide.id !== id));
  };

  const handleBannerChange = (bannerId: string, file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (bannerId === "banner-left") {
        setBannerLeft({ ...bannerLeft, url: reader.result as string, file });
      } else {
        setBannerRight({ ...bannerRight, url: reader.result as string, file });
      }
    };
    reader.readAsDataURL(file);
  };

  // Save handler
  const handleSave = async () => {
    if (!shopName.trim()) {
      alert("Shop name is required");
      return;
    }

    setSaving(true);
    try {
      const updateData = {
        name: shopName,
        logo: logoFile || undefined,
        banner: introImageFile || undefined,
      };

      await updateStoreSettings(storeId, updateData);
      alert("✅ Changes saved successfully!");
    } catch (error) {
      console.error("Failed to save:", error);
      const err = error as { response?: { data?: { message?: string } } };
      alert(err.response?.data?.message || "Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="appearance-page-new">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="appearance-page-new">
      {/* Header with Save Button */}
      <div className="page-header">
        <div className="header-left">
          <h1>
            <span className="material-symbols-outlined">palette</span>
            Store Appearance
          </h1>
          <p className="subtitle">Customize your store's look and feel</p>
        </div>
        <button onClick={handleSave} className="save-button" disabled={saving}>
          {saving ? (
            <>
              <span className="spinner-small"></span>
              Saving...
            </>
          ) : (
            <>
              <span className="material-symbols-outlined">save</span>
              Save Changes
            </>
          )}
        </button>
      </div>

      {/* Tabs Navigation */}
      <div className="tabs-container">
        <div className="tabs-nav">
          <button
            className={`tab-button ${activeTab === "branding" ? "active" : ""}`}
            onClick={() => setActiveTab("branding")}
          >
            <span className="material-symbols-outlined tab-icon">palette</span>
            General Branding
          </button>
          <button
            className={`tab-button ${activeTab === "homepage" ? "active" : ""}`}
            onClick={() => setActiveTab("homepage")}
          >
            <span className="material-symbols-outlined tab-icon">home</span>
            Homepage
          </button>
          <button
            className={`tab-button ${activeTab === "introduction" ? "active" : ""
              }`}
            onClick={() => setActiveTab("introduction")}
          >
            <span className="material-symbols-outlined tab-icon">description</span>
            Introduction Page
          </button>
        </div>

        {/* Tab Content */}
        <div className="tabs-content">
          {/* TAB 1: BRANDING */}
          {activeTab === "branding" && (
            <div className="tab-panel">
              <div className="form-grid">
                {/* Shop Name */}
                <div className="form-group full-width">
                  <label htmlFor="shop-name">
                    Shop Name <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="shop-name"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="Enter your shop name"
                    className="input-field"
                  />
                  <span className="hint">
                    This appears in your header and browser title
                  </span>
                </div>

                {/* Store Logo */}
                <div className="form-group">
                  <label>Store Logo</label>
                  <div className="image-upload-card">
                    {logoPreview ? (
                      <div className="image-preview">
                        <img src={logoPreview} alt="Logo" />
                        <div className="image-actions">
                          <label htmlFor="logo-input" className="btn-change">
                            Change
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setLogoPreview("");
                              setLogoFile(null);
                            }}
                            className="btn-remove"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label
                        htmlFor="logo-input"
                        className="upload-placeholder"
                      >
                        <div className="upload-icon">
                          <span className="material-symbols-outlined">add_photo_alternate</span>
                        </div>
                        <p>Click to upload logo</p>
                        <span>Recommended: 200x200px (Max 10MB)</span>
                      </label>
                    )}
                    <input
                      type="file"
                      id="logo-input"
                      accept="image/*"
                      onChange={handleLogoChange}
                      className="file-input"
                    />
                  </div>
                </div>

                {/* Favicon */}
                <div className="form-group">
                  <label>Favicon (Optional)</label>
                  <div className="image-upload-card small">
                    {faviconPreview ? (
                      <div className="image-preview">
                        <img src={faviconPreview} alt="Favicon" />
                        <div className="image-actions">
                          <label htmlFor="favicon-input" className="btn-change">
                            Change
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setFaviconPreview("");
                            }}
                            className="btn-remove"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label
                        htmlFor="favicon-input"
                        className="upload-placeholder"
                      >
                        <div className="upload-icon small">
                          <span className="material-symbols-outlined">bookmark</span>
                        </div>
                        <p>Upload Favicon</p>
                        <span>32x32px (Max 5MB)</span>
                      </label>
                    )}
                    <input
                      type="file"
                      id="favicon-input"
                      accept="image/*"
                      onChange={handleFaviconChange}
                      className="file-input"
                    />
                  </div>
                  <span className="hint">Browser tab icon</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HOMEPAGE */}
          {activeTab === "homepage" && (
            <div className="tab-panel">
              {/* Hero Slider */}
              <div className="section-card">
                <h3 className="section-title">Hero Slider (Main Banners)</h3>
                <p className="section-description">
                  Upload multiple images for your homepage carousel. Recommended
                  size: 1920x600px
                </p>

                <div className="slides-grid">
                  {heroSlides.map((slide) => (
                    <div key={slide.id} className="slide-item">
                      <img src={slide.url} alt="Slide" />
                      <button
                        onClick={() => removeHeroSlide(slide.id)}
                        className="btn-delete"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  <button onClick={addHeroSlide} className="add-slide-button">
                    <span className="plus-icon">+</span>
                    <p>Add Slide</p>
                  </button>
                </div>
              </div>

              {/* Featured Banners */}
              <div className="section-card">
                <h3 className="section-title">Featured Banners</h3>
                <p className="section-description">
                  Two promotional banners displayed mid-page
                </p>

                <div className="banners-grid">
                  {/* Left Banner */}
                  <div className="banner-slot">
                    <label className="banner-label">{bannerLeft.name}</label>
                    {bannerLeft.url ? (
                      <div className="banner-preview vertical">
                        <img src={bannerLeft.url} alt="Left Banner" />
                        <label
                          htmlFor="banner-left-input"
                          className="btn-change-banner"
                        >
                          Change
                        </label>
                      </div>
                    ) : (
                      <label
                        htmlFor="banner-left-input"
                        className="banner-placeholder vertical"
                      >
                        <div className="upload-icon"><span className="material-symbols-outlined">image</span></div>
                        <p>Upload Banner</p>
                        <span>600x800px</span>
                      </label>
                    )}
                    <input
                      type="file"
                      id="banner-left-input"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleBannerChange("banner-left", file);
                      }}
                      className="file-input"
                    />
                  </div>

                  {/* Right Banner */}
                  <div className="banner-slot">
                    <label className="banner-label">{bannerRight.name}</label>
                    {bannerRight.url ? (
                      <div className="banner-preview horizontal">
                        <img src={bannerRight.url} alt="Right Banner" />
                        <label
                          htmlFor="banner-right-input"
                          className="btn-change-banner"
                        >
                          Change
                        </label>
                      </div>
                    ) : (
                      <label
                        htmlFor="banner-right-input"
                        className="banner-placeholder horizontal"
                      >
                        <div className="upload-icon">
                          <span className="material-symbols-outlined">image</span>
                        </div>
                        <p>Upload Banner</p>
                        <span>800x400px</span>
                      </label>
                    )}
                    <input
                      type="file"
                      id="banner-right-input"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleBannerChange("banner-right", file);
                      }}
                      className="file-input"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: INTRODUCTION */}
          {activeTab === "introduction" && (
            <div className="tab-panel">
              {/* Cover Image */}
              <div className="form-group full-width">
                <label>Page Cover Image</label>
                <div className="cover-upload">
                  {introImage ? (
                    <div className="cover-preview">
                      <img src={introImage} alt="Cover" />
                      <label
                        htmlFor="intro-image-input"
                        className="btn-change-cover"
                      >
                        Change Cover Image
                      </label>
                    </div>
                  ) : (
                    <label
                      htmlFor="intro-image-input"
                      className="cover-placeholder"
                    >
                      <div className="upload-icon">
                        <span className="material-symbols-outlined">image</span>
                      </div>
                      <p>Upload Cover Image</p>
                      <span>Recommended: 1920x400px (Max 10MB)</span>
                    </label>
                  )}
                  <input
                    type="file"
                    id="intro-image-input"
                    accept="image/*"
                    onChange={handleIntroImageChange}
                    className="file-input"
                  />
                </div>
              </div>

              {/* Headline */}
              <div className="form-group full-width">
                <label htmlFor="intro-headline">Page Headline</label>
                <input
                  type="text"
                  id="intro-headline"
                  value={introHeadline}
                  onChange={(e) => setIntroHeadline(e.target.value)}
                  placeholder="e.g., About Our Story"
                  className="input-field"
                />
              </div>

              {/* Content */}
              <div className="form-group full-width">
                <label htmlFor="intro-content">Main Content</label>
                <textarea
                  id="intro-content"
                  value={introContent}
                  onChange={(e) => setIntroContent(e.target.value)}
                  placeholder="Write your store's story here..."
                  className="textarea-field"
                  rows={12}
                />
                <span className="hint">
                  Tell customers about your brand, mission, and values
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Appearance;
