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
  url: string; // Display URL (with API_BASE prefix if needed)
  rawUrl?: string; // Original URL from database (for deletion handling)
  file?: File;
}

interface CategoryBanner {
  id: string;
  imageUrl: string; // Display URL (with API_BASE prefix if needed)
  rawImageUrl?: string; // Original URL from database (for deletion handling)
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
  const [discountBanner, setDiscountBanner] = useState<string>("");
  const [discountBannerFile, setDiscountBannerFile] = useState<File | null>(
    null,
  );
  const [marketplaceCardBanner, setMarketplaceCardBanner] =
    useState<string>("");
  const [marketplaceCardBannerFile, setMarketplaceCardBannerFile] =
    useState<File | null>(null);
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
  const [introCoverFeatures, setIntroCoverFeatures] = useState<
    Array<{ icon: string; text: string }>
  >([
    { icon: "setting", text: "100% guaranteed high quality" },
    { icon: "phone", text: "24/7 customer support" },
    { icon: "rocket", text: "Fast and secure delivery" },
  ]);
  // State: About System (Shop Image)
  const [shopImage, setShopImage] = useState<string>("");
  const [shopImageFile, setShopImageFile] = useState<File | null>(null);
  const [shopTitle, setShopTitle] = useState("");
  const [shopDescription, setShopDescription] = useState("");

  // State: Field Section (8 items with icon + text)
  const [fieldDescription, setFieldDescription] = useState("");
  const [fieldItems, setFieldItems] = useState<
    Array<{ icon: string; text: string }>
  >([
    { icon: "FieldWifiIcon", text: "Tiện ích điều khiển từ xa" },
    { icon: "FieldSunIcon", text: "Tiện ích điều khiển hệ thống chiếu sáng" },
    {
      icon: "FieldThermometerIcon",
      text: "Tự động điều chỉnh nhiệt độ máy lạnh",
    },
    { icon: "FieldLayersIcon", text: "Tiện ích điều khiển rèm cửa tự động" },
    { icon: "FieldLockIcon", text: "Kiểm soát cảnh báo hệ thống an ninh" },
    { icon: "FieldBellIcon", text: "Cảnh báo cháy, khói kết hợp rò rỉ khí ga" },
    { icon: "FieldDropletIcon", text: "Tiện ích tưới nước tự động" },
    { icon: "FieldCpuIcon", text: "Quản lý thiết bị điện và tiết kiệm điện" },
  ]);
  const fieldItemTextSuggestions = [
    "Thời trang",
    "Thời trang nam",
    "Thời trang nữ",
    "Phụ kiện thời trang",
    "Mỹ phẩm và làm đẹp",
    "Điện thoại và phụ kiện",
    "Đồ gia dụng",
    "Mẹ và bé",
    "Thực phẩm và đồ uống",
    "Nội thất và trang trí",
    "Thể thao và dã ngoại",
    "Sách và văn phòng phẩm",
  ];

  // State: Process Section
  const [processDescription, setProcessDescription] = useState("");

  // State: Slides Section (3 items with image, title, subtitle)
  const [slidesDescription, setSlidesDescription] = useState("");
  const [slidesItems, setSlidesItems] = useState<
    Array<{ image: string; title: string; subtitle: string }>
  >([
    { image: "", title: "VinHomes", subtitle: "Smart Home" },
    { image: "", title: "VinHomes", subtitle: "Smart Home" },
    { image: "", title: "VinHomes", subtitle: "Smart Home" },
  ]);
  // State: Slide image files for upload
  const [slideImageFiles, setSlideImageFiles] = useState<(File | null)[]>([
    null,
    null,
    null,
  ]);
  const [slideImagePreviews, setSlideImagePreviews] = useState<string[]>([
    "",
    "",
    "",
  ]);

  // --- 3. LOAD SETTINGS ---
  useEffect(() => {
    const loadSettings = async () => {
      if (!storeId) {
        setLoading(false);
        return;
      }

      try {
        const data = await getStoreSettings(storeId);

        // Helper function to get correct URL
        const getImageUrl = (url: string) => {
          if (!url) return "";
          return url.startsWith("http") ? url : `${API_BASE}${url}`;
        };

        // 1. Branding
        setShopName(data.name || "");
        if (data.logoUrl) setLogoPreview(getImageUrl(data.logoUrl));
        // if (data.faviconUrl) setFaviconPreview(getImageUrl(data.faviconUrl)); // Future feature

        // 2. Homepage - Hero Banners
        if (data.heroBanners && Array.isArray(data.heroBanners)) {
          setHeroSlides(
            data.heroBanners.map((url: string, index: number) => ({
              id: `server-slide-${index}`,
              url: getImageUrl(url),
              rawUrl: url, // Store original URL for deletion handling
            })),
          );
        }

        // 3. Homepage - Category Banners
        if (data.categoryBanners && Array.isArray(data.categoryBanners)) {
          console.log(
            "📦 Loading category banners from DB:",
            data.categoryBanners,
          );
          setCategoryBanners(
            data.categoryBanners.map((banner, index: number) => ({
              id: banner.id || `server-cat-${index}`,
              // imageUrl is already full Supabase URL, don't add API_BASE prefix
              imageUrl: banner.imageUrl, // Display URL
              rawImageUrl: banner.imageUrl, // Store raw URL for metadata/deletion
              header: banner.header || "",
              content: banner.content || "",
            })),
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

        // 5.5. Homepage - Discount Banner (horizontal background)
        if (data.discountBanner) {
          setDiscountBanner(getImageUrl(data.discountBanner));
        }
        // 5.6 Marketplace card banner
        if ((data as any).marketplaceCardBanner) {
          setMarketplaceCardBanner(
            getImageUrl((data as any).marketplaceCardBanner),
          );
        }

        // 6. Intro Page
        if (data.introCoverUrl) {
          setIntroImage(getImageUrl(data.introCoverUrl));
        }
        if (data.introHeadline) setIntroHeadline(data.introHeadline);
        if (data.introContent) setIntroContent(data.introContent);
        if (data.introCoverFeatures && Array.isArray(data.introCoverFeatures)) {
          setIntroCoverFeatures(data.introCoverFeatures);
        }

        // 7. About System (Shop Image)
        if (data.introShopImage) {
          setShopImage(getImageUrl(data.introShopImage));
        }
        if (data.introShopTitle) setShopTitle(data.introShopTitle);
        if (data.introShopDescription)
          setShopDescription(data.introShopDescription);

        // 8. Field Section
        if (data.introFieldDescription)
          setFieldDescription(data.introFieldDescription);
        if (data.introFieldItems && Array.isArray(data.introFieldItems)) {
          setFieldItems(data.introFieldItems);
        }

        // 9. Process Section
        if (data.introProcessDescription)
          setProcessDescription(data.introProcessDescription);

        // 10. Slides Section
        if (data.introSlidesDescription)
          setSlidesDescription(data.introSlidesDescription);
        if (data.introSlides && Array.isArray(data.introSlides)) {
          setSlidesItems(data.introSlides);
          // Set previews from existing images
          const previews = data.introSlides.map((item: { image: string }) =>
            item.image ? getImageUrl(item.image) : "",
          );
          setSlideImagePreviews(previews);
        }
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
    setPreview: (preview: string) => void,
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
    value: string,
  ) => {
    setCategoryBanners(
      categoryBanners.map((b) => (b.id === id ? { ...b, [field]: value } : b)),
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

  // Discount Banner Handler
  const handleDiscountBannerImage = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setDiscountBanner(reader.result as string);
      setDiscountBannerFile(file);
    };
    reader.readAsDataURL(file);
  };

  // Marketplace card banner handler
  const handleMarketplaceCardImage = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setMarketplaceCardBanner(reader.result as string);
      setMarketplaceCardBannerFile(file);
    };
    reader.readAsDataURL(file);
  };

  // Horizontal Banner Handlers
  const updateHorizontalBannerItem = (
    id: string,
    field: keyof HorizontalBannerItem,
    value: string,
  ) => {
    setHorizontalBanners(
      horizontalBanners.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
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
      // ===== REFACTORED: Mixed State Array Handling =====
      // Build slide metadata array preserving order
      const slidesMetadata = heroSlides.map((slide, index) => ({
        index,
        type: (slide.file ? "new" : "existing") as "new" | "existing",
        url: slide.file ? null : slide.rawUrl || slide.url,
      }));

      // Extract only NEW files in order
      const heroBannerFiles = heroSlides
        .filter((s) => s.file)
        .map((s) => s.file!);

      // ===== Category Banners - Mixed State =====
      const categoryBannersMetadata = categoryBanners.map((banner, index) => ({
        index,
        type: (banner.file ? "new" : "existing") as "new" | "existing",
        imageUrl: banner.file ? null : banner.rawImageUrl || banner.imageUrl, // Use raw URL for deletion matching
        header: banner.header,
        content: banner.content,
      }));

      const categoryBannerFiles = categoryBanners
        .filter((b) => b.file)
        .map((b) => b.file!);

      console.log("📦 Sending slides metadata:", slidesMetadata);
      console.log(
        "📦 Sending category banners metadata:",
        categoryBannersMetadata,
      );
      console.log("📤 Uploading new slides:", heroBannerFiles.length);
      console.log(
        "📤 Uploading new category banners:",
        categoryBannerFiles.length,
      );
      console.log("🎯 Total slides in state:", heroSlides.length);
      console.log(
        "🎯 Total category banners in state:",
        categoryBanners.length,
      );

      // 2. Update Appearance (Multipart/Form-data logic handled in API service)
      await updateStoreAppearance(storeId, {
        logo: logoFile || undefined,
        heroBanners: heroBannerFiles.length > 0 ? heroBannerFiles : undefined,
        // Only send metadata if there are slides (new or existing)
        slidesMetadata: heroSlides.length > 0 ? slidesMetadata : undefined,

        // Category Banners - Mixed State
        categoryBanners:
          categoryBannerFiles.length > 0 ? categoryBannerFiles : undefined,
        categoryBannersMetadata:
          categoryBanners.length > 0 ? categoryBannersMetadata : undefined,

        verticalBanner: verticalBanner.file || undefined,
        verticalBannerData: {
          productName: verticalBanner.productName,
          discount: verticalBanner.discount,
          ctaText: verticalBanner.ctaText,
        },

        discountBanner: discountBannerFile || undefined,
        marketplaceCardBanner: marketplaceCardBannerFile || undefined,

        horizontalBannerData: horizontalBanners,

        introCover: introImageFile || undefined,
        introHeadline: introHeadline,
        introContent: introContent,
        introCoverFeatures: introCoverFeatures,
        introShopImage: shopImageFile || undefined,
        introShopTitle: shopTitle,
        introShopDescription: shopDescription,
        introFieldDescription: fieldDescription,
        introFieldItems: fieldItems,
        introProcessDescription: processDescription,
        introSlidesDescription: slidesDescription,
        introSlides: slidesItems,
        introSlideImage1: slideImageFiles[0] || undefined,
        introSlideImage2: slideImageFiles[1] || undefined,
        introSlideImage3: slideImageFiles[2] || undefined,
        // REMOVED: appendHeroBanners - no longer needed with metadata approach
      });

      // 3. Update Basic Settings
      await updateStoreSettings(storeId, { name: shopName });

      // REMOVED: Cleanup call - backend already handles deletion during upload
      // No need to cleanup after every save since upload logic deletes old files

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
          <h1>Store Appearance</h1>
          <p className="subtitle">Customize your store's look and feel</p>
        </div>
        <button onClick={handleSave} className="save-button" disabled={saving}>
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>

      {/* Tabs */}
      <div className="tabs-container">
        <div className="tabs-nav">
          <button
            className={`tab-button ${activeTab === "branding" ? "active" : ""}`}
            onClick={() => setActiveTab("branding")}
          >
            General Branding
          </button>
          <button
            className={`tab-button ${activeTab === "homepage" ? "active" : ""}`}
            onClick={() => setActiveTab("homepage")}
          >
            Homepage
          </button>
          <button
            className={`tab-button ${
              activeTab === "introduction" ? "active" : ""
            }`}
            onClick={() => setActiveTab("introduction")}
          >
            Introduction
          </button>
        </div>

        <div className="tabs-content">
          {/* TAB 1: BRANDING */}
          {activeTab === "branding" && (
            <div className="tab-panel">
              {/* Shop Name */}
              <div className="form-group full-width">
                <label>
                  Shop Name <span className="required">*</span>
                </label>
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="input-field"
                  placeholder="Enter your shop name"
                  aria-label="Shop name"
                />
              </div>

              {/* Store Logo */}
              <div className="form-group">
                <label>Store Logo</label>
                <div className="logo-upload-wrapper">
                  {logoPreview ? (
                    <div className="logo-preview">
                      <div className="logo-image">
                        <img src={logoPreview} alt="Store Logo" />
                      </div>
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
                  ) : (
                    <label className="logo-upload-box">
                      <input
                        type="file"
                        onChange={handleLogoChange}
                        accept="image/*"
                        style={{ display: "none" }}
                        aria-label="Upload logo"
                      />
                      <div className="upload-content">
                        <div className="upload-icon">📷</div>
                        <p className="upload-text">Click to upload</p>
                        <p className="upload-hint">PNG, JPG (max 5MB)</p>
                      </div>
                    </label>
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
                            e.target.value,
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
                            e.target.value,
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

              {/* Vertical Banner - Simple Image Upload */}
              <div className="section-card">
                <h3>Vertical Sidebar Banner</h3>
                <p className="section-description">
                  Banner dọc hiển thị bên cạnh danh sách sản phẩm mới nhất. Kích
                  thước khuyến nghị: 300x650px
                </p>
                <div className="vertical-banner-upload">
                  {verticalBanner.imageUrl ? (
                    <div
                      style={{
                        position: "relative",
                        width: "150px",
                        maxWidth: "150px",
                      }}
                    >
                      <img
                        src={verticalBanner.imageUrl}
                        alt="Vertical Banner"
                        style={{
                          width: "150px",
                          maxWidth: "150px",
                          height: "325px",
                          maxHeight: "325px",
                          objectFit: "cover",
                          borderRadius: "12px",
                          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
                        }}
                      />
                      <div className="banner-actions">
                        <label htmlFor="vb-input" className="btn-change">
                          Thay đổi ảnh
                        </label>
                        <button
                          type="button"
                          className="btn-remove"
                          onClick={() =>
                            setVerticalBanner({
                              imageUrl: "",
                              productName: "",
                              discount: "",
                              ctaText: "",
                            })
                          }
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label
                      htmlFor="vb-input"
                      style={{
                        width: "150px",
                        maxWidth: "150px",
                        height: "325px",
                        maxHeight: "325px",
                        border: "2px dashed #cbd5e0",
                        borderRadius: "12px",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        background: "#f7fafc",
                      }}
                    >
                      <span style={{ fontSize: "2rem", color: "#a0aec0" }}>
                        +
                      </span>
                      <span style={{ color: "#718096", fontWeight: 500 }}>
                        Upload Banner
                      </span>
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
                </div>
              </div>

              {/* Discount Banner - Horizontal Background */}
              <div className="section-card">
                <h3>Discount Banner (Horizontal)</h3>
                <p className="section-description">
                  Banner ngang hiển thị trong phần đăng ký nhận ưu đãi. Kích
                  thước khuyến nghị: 1920x186px
                </p>
                <div className="discount-banner-upload">
                  {discountBanner ? (
                    <div
                      style={{
                        position: "relative",
                        width: "100%",
                        maxWidth: "500px",
                      }}
                    >
                      <img
                        src={discountBanner}
                        alt="Discount Banner"
                        style={{
                          width: "100%",
                          maxWidth: "500px",
                          height: "80px",
                          maxHeight: "80px",
                          objectFit: "cover",
                          borderRadius: "12px",
                          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
                        }}
                      />
                      <div
                        className="banner-actions"
                        style={{
                          display: "flex",
                          gap: "0.5rem",
                          justifyContent: "center",
                          marginTop: "1rem",
                        }}
                      >
                        <label
                          htmlFor="db-input"
                          className="btn-change"
                          style={{
                            padding: "0.5rem 1rem",
                            background: "#667eea",
                            color: "white",
                            borderRadius: "6px",
                            cursor: "pointer",
                          }}
                        >
                          Thay đổi ảnh
                        </label>
                        <button
                          type="button"
                          className="btn-remove"
                          style={{
                            padding: "0.5rem 1rem",
                            background: "white",
                            color: "#e53e3e",
                            border: "1px solid #e53e3e",
                            borderRadius: "6px",
                            cursor: "pointer",
                          }}
                          onClick={() => {
                            setDiscountBanner("");
                            setDiscountBannerFile(null);
                          }}
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label
                      htmlFor="db-input"
                      style={{
                        width: "100%",
                        maxWidth: "500px",
                        height: "80px",
                        maxHeight: "80px",
                        border: "2px dashed #cbd5e0",
                        borderRadius: "12px",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        background: "#f7fafc",
                      }}
                    >
                      <span style={{ fontSize: "2rem", color: "#a0aec0" }}>
                        +
                      </span>
                      <span style={{ color: "#718096", fontWeight: 500 }}>
                        Upload Discount Banner
                      </span>
                    </label>
                  )}
                  <input
                    id="db-input"
                    type="file"
                    hidden
                    accept="image/*"
                    aria-label="Upload discount banner"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleDiscountBannerImage(file);
                    }}
                  />
                </div>
              </div>

              {/* Marketplace Card Banner (for marketplace card image) */}
              <div className="section-card">
                <h3>Marketplace Card Banner</h3>
                <p className="section-description">
                  Hình ảnh hiển thị trên thẻ shop ở trang Marketplace. Khuyến
                  nghị: 1200x360px
                </p>
                <div className="discount-banner-upload">
                  {marketplaceCardBanner ? (
                    <div
                      style={{
                        position: "relative",
                        width: "100%",
                        maxWidth: "500px",
                      }}
                    >
                      <img
                        src={marketplaceCardBanner}
                        alt="Marketplace Card Banner"
                        style={{
                          width: "100%",
                          maxWidth: "500px",
                          height: "120px",
                          objectFit: "cover",
                          borderRadius: "12px",
                          boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
                        }}
                      />
                      <div
                        className="banner-actions"
                        style={{
                          display: "flex",
                          gap: "0.5rem",
                          justifyContent: "center",
                          marginTop: "1rem",
                        }}
                      >
                        <label
                          htmlFor="mcb-input"
                          className="btn-change"
                          style={{
                            padding: "0.5rem 1rem",
                            background: "#667eea",
                            color: "white",
                            borderRadius: "6px",
                            cursor: "pointer",
                          }}
                        >
                          Thay đổi ảnh
                        </label>
                        <button
                          type="button"
                          className="btn-remove"
                          style={{
                            padding: "0.5rem 1rem",
                            background: "white",
                            color: "#e53e3e",
                            border: "1px solid #e53e3e",
                            borderRadius: "6px",
                            cursor: "pointer",
                          }}
                          onClick={() => {
                            setMarketplaceCardBanner("");
                            setMarketplaceCardBannerFile(null);
                          }}
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label
                      htmlFor="mcb-input"
                      style={{
                        width: "100%",
                        maxWidth: "500px",
                        height: "120px",
                        border: "2px dashed #cbd5e0",
                        borderRadius: "12px",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        background: "#f7fafc",
                      }}
                    >
                      <span style={{ fontSize: "2rem", color: "#a0aec0" }}>
                        +
                      </span>
                      <span style={{ color: "#718096", fontWeight: 500 }}>
                        Upload Marketplace Card Banner
                      </span>
                    </label>
                  )}
                  <input
                    id="mcb-input"
                    type="file"
                    hidden
                    accept="image/*"
                    aria-label="Upload marketplace card banner"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleMarketplaceCardImage(file);
                    }}
                  />
                </div>
              </div>

              {/* Horizontal Banners (Fixed Syntax Error Here) */}
              <div className="section-card horizontal-service-section">
                <h3 className="section-title">
                  <span className="material-symbols-outlined">view_list</span>
                  Horizontal Service Items
                </h3>
                <p className="section-description">
                  Thiết lập 4 dịch vụ nổi bật hiển thị trên trang chủ
                </p>
                <div className="horizontal-banner-list">
                  {horizontalBanners.map((item, index) => (
                    <div key={item.id} className="horizontal-banner-item">
                      <div className="service-number">{index + 1}</div>
                      <select
                        value={item.icon}
                        onChange={(e) =>
                          updateHorizontalBannerItem(
                            item.id,
                            "icon",
                            e.target.value,
                          )
                        }
                        className="icon-select"
                        aria-label="Select service icon"
                      >
                        <optgroup label="Dịch vụ cơ bản">
                          <option value="transit">🚚 Giao hàng</option>
                          <option value="truck">🚛 Vận chuyển</option>
                          <option value="guarantee">✓ Cam kết</option>
                          <option value="hours">⏰ Thời gian</option>
                          <option value="headset">🎧 Hỗ trợ</option>
                        </optgroup>
                        <optgroup label="Thanh toán & Bảo hành">
                          <option value="shield">🛡️ Bảo vệ</option>
                          <option value="creditcard">💳 Thanh toán</option>
                          <option value="refresh">🔄 Đổi trả</option>
                        </optgroup>
                        <optgroup label="Khuyến mãi & Đánh giá">
                          <option value="gift">🎁 Quà tặng</option>
                          <option value="star">⭐ Đánh giá</option>
                          <option value="award">🏆 Giải thưởng</option>
                        </optgroup>
                        <optgroup label="Khác">
                          <option value="clock">🕐 Đồng hồ</option>
                          <option value="support">🔔 Thông báo</option>
                          <option value="package">📦 Gói hàng</option>
                        </optgroup>
                      </select>
                      <input
                        type="text"
                        placeholder="Tiêu đề dịch vụ..."
                        value={item.title}
                        onChange={(e) =>
                          updateHorizontalBannerItem(
                            item.id,
                            "title",
                            e.target.value,
                          )
                        }
                        className="service-input"
                      />
                      <input
                        type="text"
                        placeholder="Mô tả chi tiết..."
                        value={item.description}
                        onChange={(e) =>
                          updateHorizontalBannerItem(
                            item.id,
                            "description",
                            e.target.value,
                          )
                        }
                        className="service-input"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: INTRODUCTION */}
          {activeTab === "introduction" && (
            <div className="tab-panel introduction-tab">
              {/* Cover Image Section */}
              <div className="section-card">
                <h3 className="section-title">
                  <span className="material-symbols-outlined">image</span>
                  Cover Image
                </h3>
                <p className="section-description">
                  Hình ảnh banner cho trang Giới thiệu. Kích thước khuyến nghị:
                  1920x600px
                </p>
                <div className="cover-upload">
                  {introImage ? (
                    <div className="cover-preview">
                      <img src={introImage} alt="Cover" />
                      <div className="cover-overlay">
                        <label
                          htmlFor="intro-file"
                          className="btn-change-cover"
                        >
                          <span className="material-symbols-outlined">
                            edit
                          </span>
                          Thay đổi ảnh
                        </label>
                        <button
                          type="button"
                          className="btn-remove-cover"
                          onClick={() => {
                            setIntroImage("");
                            setIntroImageFile(null);
                          }}
                        >
                          <span className="material-symbols-outlined">
                            delete
                          </span>
                          Xóa
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label htmlFor="intro-file" className="cover-placeholder">
                      <div className="upload-icon">
                        <span className="material-symbols-outlined">
                          add_photo_alternate
                        </span>
                      </div>
                      <p>Upload Cover Image</p>
                      <span>Kéo thả hoặc click để chọn ảnh</span>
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

              {/* Content Section */}
              {/* <div className="section-card">
                <h3 className="section-title">
                  <span className="material-symbols-outlined">article</span>
                  Nội dung giới thiệu
                </h3>
                <p className="section-description">
                  Tiêu đề và nội dung hiển thị trên trang Giới thiệu
                </p>

                <div className="intro-form-fields">
                  <div className="form-group">
                    <label>
                      <span className="material-symbols-outlined">title</span>
                      Tiêu đề chính (Headline)
                    </label>
                    <input
                      type="text"
                      value={introHeadline}
                      onChange={(e) => setIntroHeadline(e.target.value)}
                      className="input-field"
                      placeholder="Ví dụ: Chào mừng đến với cửa hàng của chúng tôi"
                      aria-label="Introduction headline"
                    />
                  </div>

                  <div className="form-group">
                    <label>
                      <span className="material-symbols-outlined">
                        description
                      </span>
                      Nội dung chi tiết
                    </label>
                    <textarea
                      value={introContent}
                      onChange={(e) => setIntroContent(e.target.value)}
                      className="textarea-field"
                      rows={8}
                      placeholder="Mô tả về cửa hàng, lịch sử, sứ mệnh, giá trị cốt lõi..."
                      aria-label="Introduction content"
                    />
                  </div>
                </div>
              </div> */}

              {/* Cover Features Section */}
              <div className="section-card cover-features-section">
                <h3 className="section-title">
                  <span className="material-symbols-outlined">stars</span>
                  Điểm nổi bật (Cover Features)
                </h3>
                <p className="section-description">
                  Hiển thị 3 điểm nổi bật trên banner giới thiệu
                </p>

                <div className="cover-features-list">
                  {introCoverFeatures.map((feature, index) => (
                    <div key={index} className="cover-feature-item">
                      <div className="feature-number">{index + 1}</div>
                      <select
                        value={feature.icon}
                        onChange={(e) => {
                          const updated = [...introCoverFeatures];
                          updated[index].icon = e.target.value;
                          setIntroCoverFeatures(updated);
                        }}
                        className="icon-select"
                        aria-label={`Feature ${index + 1} icon`}
                      >
                        <optgroup label="Chất lượng">
                          <option value="setting">⚙️ Cài đặt</option>
                          <option value="guarantee">✓ Cam kết</option>
                          <option value="shield">🛡️ Bảo vệ</option>
                          <option value="award">🏆 Giải thưởng</option>
                          <option value="star">⭐ Đánh giá</option>
                        </optgroup>
                        <optgroup label="Hỗ trợ">
                          <option value="phone">📞 Điện thoại</option>
                          <option value="headset">🎧 Hỗ trợ</option>
                          <option value="support">🔔 Thông báo</option>
                          <option value="hours">⏰ 24/7</option>
                        </optgroup>
                        <optgroup label="Giao hàng">
                          <option value="rocket">🚀 Tốc độ</option>
                          <option value="truck">🚛 Vận chuyển</option>
                          <option value="transit">🚚 Giao hàng</option>
                          <option value="package">📦 Gói hàng</option>
                        </optgroup>
                        <optgroup label="Khác">
                          <option value="gift">🎁 Quà tặng</option>
                          <option value="refresh">🔄 Đổi trả</option>
                          <option value="creditcard">💳 Thanh toán</option>
                          <option value="clock">🕐 Đồng hồ</option>
                        </optgroup>
                      </select>
                      <input
                        type="text"
                        value={feature.text}
                        onChange={(e) => {
                          const updated = [...introCoverFeatures];
                          updated[index].text = e.target.value;
                          setIntroCoverFeatures(updated);
                        }}
                        placeholder="Nhập nội dung điểm nổi bật..."
                        className="feature-text-input"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* About System Section - Shop Image */}
              <div className="section-card shop-system-section">
                <h3 className="section-title">
                  <span className="material-symbols-outlined">storefront</span>
                  Thông tin cửa hàng (About System)
                </h3>
                <p className="section-description">
                  Hiển thị ảnh và thông tin cửa hàng ở trang Giới thiệu
                </p>

                <div className="shop-system-content">
                  {/* Shop Image Upload */}
                  <div className="shop-image-upload">
                    <label className="upload-label">Ảnh cửa hàng</label>
                    {shopImage ? (
                      <div className="image-preview-container">
                        <img
                          src={shopImage}
                          alt="Shop"
                          className="shop-image-preview"
                        />
                        <div className="image-actions">
                          <label className="change-btn">
                            <span className="material-symbols-outlined">
                              edit
                            </span>
                            Đổi ảnh
                            <input
                              type="file"
                              accept="image/*"
                              hidden
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  setShopImageFile(file);
                                  setShopImage(URL.createObjectURL(file));
                                }
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            className="remove-btn"
                            onClick={() => {
                              setShopImage("");
                              setShopImageFile(null);
                            }}
                          >
                            <span className="material-symbols-outlined">
                              delete
                            </span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label className="upload-placeholder">
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setShopImageFile(file);
                              setShopImage(URL.createObjectURL(file));
                            }
                          }}
                        />
                        <span className="upload-icon material-symbols-outlined">
                          add_photo_alternate
                        </span>
                        <span className="upload-text">Upload ảnh cửa hàng</span>
                        <span className="upload-hint">
                          Khuyến nghị: 600x400px
                        </span>
                      </label>
                    )}
                  </div>

                  {/* Shop Title & Description */}
                  <div className="shop-text-fields">
                    <div className="form-group">
                      <label>
                        <span className="material-symbols-outlined">title</span>
                        Tiêu đề
                      </label>
                      <input
                        type="text"
                        value={shopTitle}
                        onChange={(e) => setShopTitle(e.target.value)}
                        className="input-field"
                        placeholder="Ví dụ: Welcome to V Smart Ideas"
                      />
                    </div>
                    <div className="form-group">
                      <label>
                        <span className="material-symbols-outlined">
                          description
                        </span>
                        Mô tả
                      </label>
                      <textarea
                        value={shopDescription}
                        onChange={(e) => setShopDescription(e.target.value)}
                        className="textarea-field"
                        rows={4}
                        placeholder="Mô tả ngắn về cửa hàng..."
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Field Section - Business Fields */}
              <div className="section-card field-section">
                <h3 className="section-title">
                  <span className="material-symbols-outlined">category</span>
                  Lĩnh vực kinh doanh (Field Section)
                </h3>
                <p className="section-description">
                  Hiển thị 8 lĩnh vực kinh doanh với icon và mô tả
                </p>

                {/* Field Description */}
                <div className="form-group field-description-group">
                  <label>
                    <span className="material-symbols-outlined">
                      description
                    </span>
                    Mô tả chung
                  </label>
                  <textarea
                    value={fieldDescription}
                    onChange={(e) => setFieldDescription(e.target.value)}
                    className="textarea-field"
                    rows={3}
                    placeholder="V SMART IDEARS cung cấp cho hệ thống nhà thông minh những sản phẩm đa dạng..."
                  />
                </div>

                {/* Field Items Grid */}
                <div className="field-items-grid">
                  {fieldItems.map((item, index) => (
                    <div key={index} className="field-item">
                      <div className="field-item-number">{index + 1}</div>
                      <select
                        value={item.icon}
                        onChange={(e) => {
                          const updated = [...fieldItems];
                          updated[index].icon = e.target.value;
                          setFieldItems(updated);
                        }}
                        className="icon-select"
                        aria-label={`Field ${index + 1} icon`}
                      >
                        <optgroup label="Điều khiển & Kết nối">
                          <option value="FieldWifiIcon">📶 Wifi/Kết nối</option>
                          <option value="FieldBluetoothIcon">
                            🔵 Bluetooth
                          </option>
                          <option value="FieldSmartphoneIcon">
                            📱 Điện thoại
                          </option>
                          <option value="FieldSettingsIcon">⚙️ Cài đặt</option>
                        </optgroup>
                        <optgroup label="Chiếu sáng & Năng lượng">
                          <option value="FieldSunIcon">☀️ Ánh sáng</option>
                          <option value="FieldMoonIcon">🌙 Chế độ tối</option>
                          <option value="FieldZapIcon">⚡ Năng lượng</option>
                          <option value="FieldBatteryIcon">🔋 Pin</option>
                        </optgroup>
                        <optgroup label="Nhiệt độ & Môi trường">
                          <option value="FieldThermometerIcon">
                            🌡️ Nhiệt độ
                          </option>
                          <option value="FieldDropletIcon">💧 Nước</option>
                          <option value="FieldCloudIcon">☁️ Thời tiết</option>
                        </optgroup>
                        <optgroup label="An ninh & Giám sát">
                          <option value="FieldLockIcon">🔒 Khóa</option>
                          <option value="FieldUnlockIcon">🔓 Mở khóa</option>
                          <option value="FieldCameraIcon">📷 Camera</option>
                          <option value="FieldEyeIcon">👁️ Giám sát</option>
                          <option value="FieldBellIcon">🔔 Cảnh báo</option>
                        </optgroup>
                        <optgroup label="Giải trí & Âm thanh">
                          <option value="FieldTvIcon">📺 TV</option>
                          <option value="FieldSpeakerIcon">🔊 Loa</option>
                          <option value="FieldMusicIcon">🎵 Nhạc</option>
                          <option value="FieldMicIcon">🎤 Mic</option>
                          <option value="FieldVolumeIcon">🔉 Âm lượng</option>
                        </optgroup>
                        <optgroup label="Thiết bị & Công nghệ">
                          <option value="FieldCpuIcon">💻 CPU</option>
                          <option value="FieldServerIcon">🖥️ Server</option>
                          <option value="FieldDatabaseIcon">📊 Database</option>
                          <option value="FieldLayersIcon">📚 Layers</option>
                          <option value="FieldToolIcon">🔧 Công cụ</option>
                        </optgroup>
                        <optgroup label="Thời gian & Lịch">
                          <option value="FieldClockIcon">🕐 Đồng hồ</option>
                          <option value="FieldCalendarIcon">📅 Lịch</option>
                          <option value="FieldWatchIcon">⌚ Đồng hồ đeo</option>
                        </optgroup>
                        <optgroup label="Vị trí & Di chuyển">
                          <option value="FieldGlobeIcon">🌍 Toàn cầu</option>
                          <option value="FieldMapPinIcon">📍 Vị trí</option>
                          <option value="FieldNavigationIcon">
                            🧭 Điều hướng
                          </option>
                          <option value="FieldTruckIcon">🚚 Vận chuyển</option>
                        </optgroup>
                        <optgroup label="Mua sắm & Tài chính">
                          <option value="FieldCartIcon">🛒 Giỏ hàng</option>
                          <option value="FieldBookmarkIcon">
                            👗 Thời trang
                          </option>
                          <option value="FieldCreditCardIcon">💳 Thẻ</option>
                          <option value="FieldDollarIcon">💵 Tiền</option>
                          <option value="FieldGiftIcon">🎁 Quà tặng</option>
                        </optgroup>
                        <optgroup label="Người dùng & Cộng đồng">
                          <option value="FieldUserIcon">👤 Người dùng</option>
                          <option value="FieldUsersIcon">👥 Nhóm</option>
                          <option value="FieldHeartIcon">❤️ Yêu thích</option>
                          <option value="FieldStarIcon">⭐ Đánh giá</option>
                        </optgroup>
                        <optgroup label="Kinh doanh & Phân tích">
                          <option value="FieldBriefcaseIcon">
                            💼 Công việc
                          </option>
                          <option value="FieldTargetIcon">🎯 Mục tiêu</option>
                          <option value="FieldTrendingUpIcon">
                            📈 Tăng trưởng
                          </option>
                          <option value="FieldBarChartIcon">
                            📊 Biểu đồ cột
                          </option>
                          <option value="FieldPieChartIcon">
                            🥧 Biểu đồ tròn
                          </option>
                          <option value="FieldAwardIcon">🏆 Giải thưởng</option>
                        </optgroup>
                        <optgroup label="Khác">
                          <option value="FieldBoxIcon">📦 Hộp</option>
                          <option value="FieldBookmarkIcon">🔖 Bookmark</option>
                          <option value="FieldFlagIcon">🚩 Cờ</option>
                        </optgroup>
                      </select>
                      <input
                        type="text"
                        value={item.text}
                        list="field-item-suggestions"
                        onChange={(e) => {
                          const updated = [...fieldItems];
                          updated[index].text = e.target.value;
                          setFieldItems(updated);
                        }}
                        placeholder="Nhập mô tả lĩnh vực..."
                        className="field-text-input"
                      />
                    </div>
                  ))}
                </div>
                <datalist id="field-item-suggestions">
                  {fieldItemTextSuggestions.map((suggestion) => (
                    <option key={suggestion} value={suggestion} />
                  ))}
                </datalist>
              </div>

              {/* Process Section - Workflow Description */}
              <div className="field-section">
                <h4 className="field-section-title">
                  📋 Quy trình làm việc (Process Section)
                </h4>
                <p className="field-section-description">
                  Thiết lập mô tả cho phần quy trình làm việc
                </p>

                <div className="input-group">
                  <label>Mô tả quy trình</label>
                  <textarea
                    value={processDescription}
                    onChange={(e) => setProcessDescription(e.target.value)}
                    placeholder="Nhập mô tả quy trình làm việc..."
                    rows={3}
                    className="textarea-input"
                  />
                </div>
              </div>

              {/* Slides Section - Product Slides */}
              <div className="field-section">
                <h4 className="field-section-title">
                  🖼️ Sản phẩm nổi bật (Slides Section)
                </h4>
                <p className="field-section-description">
                  Thiết lập mô tả và 3 sản phẩm hiển thị trong phần slides
                </p>

                <div className="input-group">
                  <label>Mô tả phần sản phẩm</label>
                  <textarea
                    value={slidesDescription}
                    onChange={(e) => setSlidesDescription(e.target.value)}
                    placeholder="Nhập mô tả cho phần sản phẩm nổi bật..."
                    rows={3}
                    className="textarea-input"
                  />
                </div>

                <div className="slides-items-grid">
                  {slidesItems.map((item, index) => (
                    <div key={index} className="slide-item">
                      <div className="slide-item-header">
                        <span className="slide-item-number">{index + 1}</span>
                        <span className="slide-item-label">
                          Sản phẩm {index + 1}
                        </span>
                      </div>

                      <div
                        className="slide-item-image"
                        onClick={() =>
                          document
                            .getElementById(`slide-file-input-${index}`)
                            ?.click()
                        }
                        style={{ cursor: "pointer" }}
                      >
                        {slideImagePreviews[index] || item.image ? (
                          <img
                            src={slideImagePreviews[index] || item.image}
                            alt={`Slide ${index + 1}`}
                          />
                        ) : (
                          <div className="slide-image-placeholder">
                            <span>📷</span>
                            <span>Click để chọn ảnh</span>
                          </div>
                        )}
                      </div>

                      <div className="slide-item-inputs">
                        <div className="input-group">
                          <label
                            htmlFor={`slide-file-input-${index}`}
                            style={{ cursor: "pointer" }}
                          >
                            📤 Upload hình ảnh
                          </label>
                          <input
                            id={`slide-file-input-${index}`}
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                // Update file state
                                const updatedFiles = [...slideImageFiles];
                                updatedFiles[index] = file;
                                setSlideImageFiles(updatedFiles);

                                // Update preview
                                const reader = new FileReader();
                                reader.onload = (event) => {
                                  const updatedPreviews = [
                                    ...slideImagePreviews,
                                  ];
                                  updatedPreviews[index] = event.target
                                    ?.result as string;
                                  setSlideImagePreviews(updatedPreviews);
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                            className="file-input"
                            style={{ display: "none" }}
                          />
                        </div>
                        <div className="input-group">
                          <label>Tiêu đề</label>
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) => {
                              const updated = [...slidesItems];
                              updated[index].title = e.target.value;
                              setSlidesItems(updated);
                            }}
                            placeholder="VD: VinHomes"
                            className="text-input"
                          />
                        </div>
                        <div className="input-group">
                          <label>Phụ đề</label>
                          <input
                            type="text"
                            value={item.subtitle}
                            onChange={(e) => {
                              const updated = [...slidesItems];
                              updated[index].subtitle = e.target.value;
                              setSlidesItems(updated);
                            }}
                            placeholder="VD: Smart Home"
                            className="text-input"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Appearance;
