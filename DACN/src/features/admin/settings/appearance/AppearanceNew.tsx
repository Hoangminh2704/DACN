// src/features/admin/settings/appearance/Appearance.tsx
import React, { useState, useEffect } from "react";
import {
  getStoreSettings,
  updateStoreSettings,
  updateStoreAppearance,
} from "../../../../services/storeSettingsApi";
import "./AppearanceNew.scss";

// --- 1. INTERFACES (Đã sửa lỗi cú pháp) ---
type TabType = "branding" | "homepage" | "introduction";

interface SlideImage {
  id: string;
  url: string;
  file?: File;
}

interface CategoryBanner {
  id: string;
  imageUrl: string;
  header: string;
  content: string;
  file?: File;
}

interface VerticalBannerData {
  imageUrl: string;
  productName: string;
  discount: string;
  ctaText: string;
  file?: File;
}

interface HorizontalBannerItem {
  id: string;
  icon: string;
  title: string;
  description: string;
}

// --- 2. COMPONENT ---
const Appearance: React.FC = () => {
  const storeId = localStorage.getItem("storeId") || "";
  const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

  // State: UI Control
  const [activeTab, setActiveTab] = useState<TabType>("branding");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // State: Tab 1 - Branding
  const [shopName, setShopName] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>("");
  // const [faviconPreview, setFaviconPreview] = useState<string>(""); // Future feature

  // State: Tab 2 - Homepage
  const [heroSlides, setHeroSlides] = useState<SlideImage[]>([]);
  const [categoryBanners, setCategoryBanners] = useState<CategoryBanner[]>([]);
  const [verticalBanner, setVerticalBanner] = useState<VerticalBannerData>({
    imageUrl: "",
    productName: "",
    discount: "",
    ctaText: "",
  });
  const [horizontalBanners, setHorizontalBanners] = useState<
    HorizontalBannerItem[]
  >([
    {
      id: "h1",
      icon: "transit",
      title: "Giao hàng toàn quốc",
      description: "Thanh toán khi nhận hàng",
    },
    {
      id: "h2",
      icon: "guarantee",
      title: "Cam kết chính hãng",
      description: "Đảm bảo chất lượng 100%",
    },
    {
      id: "h3",
      icon: "hours",
      title: "Giao hàng hỏa tốc",
      description: "Áp dụng tại Thanh Hóa",
    },
    {
      id: "h4",
      icon: "headset",
      title: "Thời gian làm việc",
      description: "Thứ 2-Chủ Nhật: 8h30 - 18h30",
    },
  ]);

  // State: Tab 3 - Introduction
  const [introImage, setIntroImage] = useState<string>("");
  const [introImageFile, setIntroImageFile] = useState<File | null>(null);
  const [introHeadline, setIntroHeadline] = useState("");
  const [introContent, setIntroContent] = useState("");

  // --- 3. LOAD SETTINGS ---
  useEffect(() => {
    const loadSettings = async () => {
      if (!storeId) {
        setLoading(false);
        return;
      }

      try {
        const data = await getStoreSettings(storeId);

        // 1. Branding
        setShopName(data.name || "");
        if (data.logoUrl) setLogoPreview(`${API_BASE}${data.logoUrl}`);
        // if (data.faviconUrl) setFaviconPreview(`${API_BASE}${data.faviconUrl}`); // Future feature

        // 2. Homepage - Hero Banners
        if (data.heroBanners && Array.isArray(data.heroBanners)) {
          setHeroSlides(
            data.heroBanners.map((url: string, index: number) => ({
              id: `server-slide-${index}`,
              url: `${API_BASE}${url}`,
            }))
          );
        }

        // 3. Homepage - Category Banners
        if (data.categoryBanners && Array.isArray(data.categoryBanners)) {
          console.log(
            "📦 Loading category banners from DB:",
            data.categoryBanners
          );
          setCategoryBanners(
            data.categoryBanners.map((banner, index: number) => ({
              id: banner.id || `server-cat-${index}`,
              // imageUrl is already full Supabase URL, don't add API_BASE prefix
              imageUrl: banner.imageUrl,
              header: banner.header || "",
              content: banner.content || "",
            }))
          );
          console.log("✅ Category banners loaded successfully");
        } else {
          console.log("⚠️ No category banners in database");
        }

        // 4. Homepage - Vertical Banner
        if (data.verticalBanner && typeof data.verticalBanner === "object") {
          const vb = data.verticalBanner;
          setVerticalBanner({
            // imageUrl is already full Supabase URL
            imageUrl: vb.imageUrl || "",
            productName: vb.productName || "",
            discount: vb.discount || "",
            ctaText: vb.ctaText || "",
          });
        }

        // 5. Homepage - Horizontal Banner Items
        if (data.horizontalBanner && Array.isArray(data.horizontalBanner)) {
          setHorizontalBanners(data.horizontalBanner);
        }

        // 6. Intro Page
        if (data.introCoverUrl)
          setIntroImage(`${API_BASE}${data.introCoverUrl}`);
        if (data.introHeadline) setIntroHeadline(data.introHeadline);
        if (data.introContent) setIntroContent(data.introContent);
      } catch (error) {
        console.error("Failed to load settings:", error);
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, [storeId, API_BASE]);

  // --- 4. HANDLERS ---

  // Image Helper
  const handleImagePreview = (
    e: React.ChangeEvent<HTMLInputElement>,
    setFile: (file: File | null) => void,
    setPreview: (preview: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        // 5MB limit
        alert("File size must be less than 5MB");
        return;
      }
      setFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  // Branding Handlers
  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    handleImagePreview(e, setLogoFile, setLogoPreview);

  // Favicon - Future feature
  // const handleFaviconChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  //   const file = e.target.files?.[0];
  //   if (file) {
  //     handleImagePreview(e, () => {}, setFaviconPreview);
  //   }
  // };

  const handleIntroImageChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    handleImagePreview(e, setIntroImageFile, setIntroImage);

  // Hero Slider Handlers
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
            { id: `new-${Date.now()}`, url: reader.result as string, file },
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

  // Category Banner Handlers
  const addCategoryBanner = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setCategoryBanners([
            ...categoryBanners,
            {
              id: `cat-${Date.now()}`,
              imageUrl: reader.result as string,
              header: "",
              content: "",
              file,
            },
          ]);
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  const removeCategoryBanner = (id: string) => {
    setCategoryBanners(categoryBanners.filter((b) => b.id !== id));
  };

  const updateCategoryBanner = (
    id: string,
    field: keyof CategoryBanner,
    value: string
  ) => {
    setCategoryBanners(
      categoryBanners.map((b) => (b.id === id ? { ...b, [field]: value } : b))
    );
  };

  // Vertical Banner Handlers
  const handleVerticalBannerImage = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setVerticalBanner({
        ...verticalBanner,
        imageUrl: reader.result as string,
        file,
      });
    };
    reader.readAsDataURL(file);
  };

  const updateVerticalBannerField = (
    field: keyof VerticalBannerData,
    value: string
  ) => {
    setVerticalBanner({ ...verticalBanner, [field]: value });
  };

  // Horizontal Banner Handlers
  const updateHorizontalBannerItem = (
    id: string,
    field: keyof HorizontalBannerItem,
    value: string
  ) => {
    setHorizontalBanners(
      horizontalBanners.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      )
    );
  };

  // SAVE Handler
  const handleSave = async () => {
    if (!shopName.trim()) {
      alert("Shop name is required");
      return;
    }

    setSaving(true);
    try {
      // 1. Prepare Files
      const heroBannerFiles = heroSlides
        .filter((s) => s.file)
        .map((s) => s.file!);
      const categoryBannerFiles = categoryBanners
        .filter((b) => b.file)
        .map((b) => b.file!);

      // 2. Update Appearance (Multipart/Form-data logic handled in API service)
      await updateStoreAppearance(storeId, {
        logo: logoFile || undefined,
        heroBanners: heroBannerFiles.length > 0 ? heroBannerFiles : undefined,

        // Complex JSON data maps
        categoryBanners:
          categoryBannerFiles.length > 0 ? categoryBannerFiles : undefined,
        categoryBannersData: categoryBanners.map((b) => ({
          header: b.header,
          content: b.content,
        })),

        verticalBanner: verticalBanner.file || undefined,
        verticalBannerData: {
          productName: verticalBanner.productName,
          discount: verticalBanner.discount,
          ctaText: verticalBanner.ctaText,
        },

        horizontalBannerData: horizontalBanners,

        introCover: introImageFile || undefined,
        introHeadline: introHeadline,
        introContent: introContent,
        appendHeroBanners: false, // Replace mode
      });

      // 3. Update Basic Settings
      await updateStoreSettings(storeId, { name: shopName });

      alert("✅ Changes saved successfully! Reloading page...");

      // Reload page to fetch updated data
      window.location.reload();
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
        <div className="loading-state">Loading...</div>
      </div>
    );
  }

  // --- 5. RENDER ---
  return (
    <div className="appearance-page-new">
      {/* Header */}
      <div className="page-header">
        <div className="header-left">
          <h1>🎨 Store Appearance</h1>
          <p className="subtitle">Customize your store's look and feel</p>
        </div>
        <button onClick={handleSave} className="save-button" disabled={saving}>
          {saving ? "Saving..." : "💾 Save Changes"}
        </button>
      </div>

      {/* Tabs */}
      <div className="tabs-container">
        <div className="tabs-nav">
          <button
            className={`tab-button ${activeTab === "branding" ? "active" : ""}`}
            onClick={() => setActiveTab("branding")}
          >
            🎨 General Branding
          </button>
          <button
            className={`tab-button ${activeTab === "homepage" ? "active" : ""}`}
            onClick={() => setActiveTab("homepage")}
          >
            🏠 Homepage
          </button>
          <button
            className={`tab-button ${
              activeTab === "introduction" ? "active" : ""
            }`}
            onClick={() => setActiveTab("introduction")}
          >
            📄 Introduction
          </button>
        </div>

        <div className="tabs-content">
          {/* TAB 1: BRANDING */}
          {activeTab === "branding" && (
            <div className="tab-panel">
              <div className="form-group full-width">
                <label>Shop Name *</label>
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="input-field"
                  placeholder="Enter shop name"
                  aria-label="Shop name"
                />
              </div>

              <div className="form-group">
                <label>Store Logo</label>
                <div className="image-upload-card">
                  {logoPreview ? (
                    <div className="image-preview">
                      <img src={logoPreview} alt="Logo" />
                      <button
                        onClick={() => {
                          setLogoPreview("");
                          setLogoFile(null);
                        }}
                        className="btn-remove"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="upload-placeholder">
                      <input
                        type="file"
                        onChange={handleLogoChange}
                        accept="image/*"
                        aria-label="Upload logo"
                      />
                      <p>Upload Logo</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HOMEPAGE */}
          {activeTab === "homepage" && (
            <div className="tab-panel">
              {/* Hero Slider */}
              <div className="section-card">
                <h3>Hero Slider</h3>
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
                    + Add Slide
                  </button>
                </div>
              </div>

              {/* Category Banners */}
              <div className="section-card">
                <h3>Category Banners</h3>
                <div className="slides-grid">
                  {categoryBanners.map((banner) => (
                    <div key={banner.id} className="category-banner-item">
                      <img src={banner.imageUrl} alt="Banner" />
                      <input
                        type="text"
                        placeholder="Header"
                        value={banner.header}
                        onChange={(e) =>
                          updateCategoryBanner(
                            banner.id,
                            "header",
                            e.target.value
                          )
                        }
                        className="banner-input"
                      />
                      <input
                        type="text"
                        placeholder="Content"
                        value={banner.content}
                        onChange={(e) =>
                          updateCategoryBanner(
                            banner.id,
                            "content",
                            e.target.value
                          )
                        }
                        className="banner-input"
                      />
                      <button
                        onClick={() => removeCategoryBanner(banner.id)}
                        className="btn-delete"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={addCategoryBanner}
                    className="add-slide-button"
                  >
                    + Add Banner
                  </button>
                </div>
              </div>

              {/* Vertical Banner */}
              <div className="section-card">
                <h3>Vertical Sidebar Banner</h3>
                <div className="vertical-banner-form">
                  {verticalBanner.imageUrl ? (
                    <div className="banner-preview vertical">
                      <img
                        src={verticalBanner.imageUrl}
                        alt="Vertical Banner"
                      />
                      <label htmlFor="vb-input" className="btn-change-banner">
                        Change
                      </label>
                    </div>
                  ) : (
                    <label htmlFor="vb-input" className="banner-placeholder">
                      Upload Banner
                    </label>
                  )}
                  <input
                    id="vb-input"
                    type="file"
                    hidden
                    accept="image/*"
                    aria-label="Upload vertical banner"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleVerticalBannerImage(file);
                    }}
                  />

                  <div className="form-fields">
                    <input
                      type="text"
                      placeholder="Product Name"
                      value={verticalBanner.productName}
                      onChange={(e) =>
                        updateVerticalBannerField("productName", e.target.value)
                      }
                      className="banner-input"
                    />
                    <input
                      type="text"
                      placeholder="Discount"
                      value={verticalBanner.discount}
                      onChange={(e) =>
                        updateVerticalBannerField("discount", e.target.value)
                      }
                      className="banner-input"
                    />
                    <input
                      type="text"
                      placeholder="CTA Text"
                      value={verticalBanner.ctaText}
                      onChange={(e) =>
                        updateVerticalBannerField("ctaText", e.target.value)
                      }
                      className="banner-input"
                    />
                  </div>
                </div>
              </div>

              {/* Horizontal Banners (Fixed Syntax Error Here) */}
              <div className="section-card">
                <h3>Horizontal Service Items</h3>
                <div className="horizontal-banner-list">
                  {horizontalBanners.map((item) => (
                    <div key={item.id} className="horizontal-banner-item">
                      <select
                        value={item.icon}
                        onChange={(e) =>
                          updateHorizontalBannerItem(
                            item.id,
                            "icon",
                            e.target.value
                          )
                        }
                        className="icon-select"
                        aria-label="Select service icon"
                      >
                        <option value="transit">🚚 Transit</option>
                        <option value="guarantee">✓ Guarantee</option>
                        <option value="hours">⏰ Hours</option>
                        <option value="headset">🎧 Headset</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Title"
                        value={item.title}
                        onChange={(e) =>
                          updateHorizontalBannerItem(
                            item.id,
                            "title",
                            e.target.value
                          )
                        }
                        className="banner-input"
                      />
                      <input
                        type="text"
                        placeholder="Description"
                        value={item.description}
                        onChange={(e) =>
                          updateHorizontalBannerItem(
                            item.id,
                            "description",
                            e.target.value
                          )
                        }
                        className="banner-input"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: INTRODUCTION */}
          {activeTab === "introduction" && (
            <div className="tab-panel">
              <div className="form-group full-width">
                <label>Cover Image</label>
                <div className="cover-upload">
                  {introImage ? (
                    <div className="cover-preview">
                      <img src={introImage} alt="Cover" />
                      <label htmlFor="intro-file" className="btn-change-cover">
                        Change
                      </label>
                    </div>
                  ) : (
                    <label htmlFor="intro-file" className="cover-placeholder">
                      Upload Cover
                    </label>
                  )}
                  <input
                    id="intro-file"
                    type="file"
                    hidden
                    accept="image/*"
                    aria-label="Upload introduction cover image"
                    onChange={handleIntroImageChange}
                  />
                </div>
              </div>
              <div className="form-group full-width">
                <label>Headline</label>
                <input
                  type="text"
                  value={introHeadline}
                  onChange={(e) => setIntroHeadline(e.target.value)}
                  className="input-field"
                  placeholder="Enter headline"
                  aria-label="Introduction headline"
                />
              </div>
              <div className="form-group full-width">
                <label>Content</label>
                <textarea
                  value={introContent}
                  onChange={(e) => setIntroContent(e.target.value)}
                  className="textarea-field"
                  rows={10}
                  placeholder="Enter content"
                  aria-label="Introduction content"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Appearance;
