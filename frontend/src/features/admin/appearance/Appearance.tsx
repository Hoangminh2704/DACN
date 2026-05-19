import React, { useState, useEffect } from "react";
import axios from "axios";
import { useAdmin } from "@shared/contexts/AdminContext";
import "./Appearance.scss";
import AdminLoading from "../../../components/AdminLoading/AdminLoading";

interface FormData {
  name: string;
  description: string;
  logoUrl: string | null;
  bannerUrl: string | null;
}

const Appearance: React.FC = () => {
  const { shop, loading } = useAdmin();

  // Form state
  const [formData, setFormData] = useState<FormData>({
    name: "",
    description: "",
    logoUrl: null,
    bannerUrl: null,
  });

  // Preview state (for local file previews)
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [marketplaceCardPreview, setMarketplaceCardPreview] = useState<
    string | null
  >(null);

  // File state (to send to backend)
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [marketplaceCardFile, setMarketplaceCardFile] = useState<File | null>(
    null,
  );

  // Loading & error state
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Initialize form with shop data
  useEffect(() => {
    if (shop) {
      setFormData({
        name: shop.name || "",
        description: shop.description || "",
        logoUrl: shop.logoUrl || null,
        bannerUrl: shop.bannerUrl || null,
      });
      setLogoPreview(shop.logoUrl || null);
      setBannerPreview(shop.bannerUrl || null);
      setMarketplaceCardPreview((shop as any).marketplaceCardBanner || null);
    }
  }, [shop]);

  // Handle text input changes
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle logo upload
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        alert("Please select a valid image file");
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert("File size should not exceed 5MB");
        return;
      }

      setLogoFile(file);

      // Create preview URL
      const previewUrl = URL.createObjectURL(file);
      setLogoPreview(previewUrl);
    }
  };

  // Handle banner upload
  const handleBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        alert("Please select a valid image file");
        return;
      }

      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        alert("File size should not exceed 10MB");
        return;
      }

      setBannerFile(file);

      // Create preview URL
      const previewUrl = URL.createObjectURL(file);
      setBannerPreview(previewUrl);
    }
  };

  // Handle marketplace card banner upload
  const handleMarketplaceCardUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        alert("Please select a valid image file");
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        alert("File size should not exceed 10MB");
        return;
      }

      setMarketplaceCardFile(file);
      const previewUrl = URL.createObjectURL(file);
      setMarketplaceCardPreview(previewUrl);
    }
  };

  // Remove logo
  const handleRemoveLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);
    setFormData((prev) => ({ ...prev, logoUrl: null }));
  };

  // Remove banner
  const handleRemoveBanner = () => {
    setBannerFile(null);
    setBannerPreview(null);
    setFormData((prev) => ({ ...prev, bannerUrl: null }));
  };

  // Remove marketplace card banner
  const handleRemoveMarketplaceCard = () => {
    setMarketplaceCardFile(null);
    setMarketplaceCardPreview(null);
  };

  // Handle save
  const handleSave = async () => {
    if (!shop?.id) {
      alert("Shop information not found");
      return;
    }

    // Reset states
    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    try {
      // Create FormData for multipart/form-data
      const submitData = new FormData();
      submitData.append("name", formData.name);
      submitData.append("description", formData.description);

      // Append logo if new file selected
      if (logoFile) {
        submitData.append("logo", logoFile);
      }

      // Append banner if new file selected
      if (bannerFile) {
        submitData.append("banner", bannerFile);
      }
      // Append marketplace card banner if new file selected
      if (marketplaceCardFile) {
        submitData.append("marketplaceCardBanner", marketplaceCardFile);
      }
      // Send to backend
      await axios.put(
        `http://localhost:4000/api/store/${shop.id}`,
        submitData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );

      setSaveSuccess(true);

      // Reset file states after successful save
      setLogoFile(null);
      setBannerFile(null);

      // Auto-hide success message after 3 seconds
      setTimeout(() => {
        setSaveSuccess(false);
      }, 3000);
    } catch (error) {
      setSaveError(
        axios.isAxiosError(error)
          ? error.response?.data?.message || "Failed to save changes"
          : "An unexpected error occurred",
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <AdminLoading
        message="Loading store information..."
        wrapperClassName="store-appearance store-appearance--loading"
      />
    );
  }

  // No shop state
  if (!shop) {
    return (
      <div className="store-appearance store-appearance--error">
        <div className="store-appearance__error">
          <span className="material-symbols-outlined">error</span>
          <p>Store information not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="store-appearance">
      {/* Header */}
      <div className="store-appearance__header">
        <div className="store-appearance__header-content">
          <h1 className="store-appearance__title">Store Appearance</h1>
          <p className="store-appearance__subtitle">
            Customize your storefront branding and visual identity
          </p>
        </div>
      </div>

      {/* Success Message */}
      {saveSuccess && (
        <div className="store-appearance__alert store-appearance__alert--success">
          <span className="material-symbols-outlined">check_circle</span>
          <span>Changes saved successfully!</span>
        </div>
      )}

      {/* Error Message */}
      {saveError && (
        <div className="store-appearance__alert store-appearance__alert--error">
          <span className="material-symbols-outlined">error</span>
          <span>{saveError}</span>
        </div>
      )}

      {/* Main Content */}
      <div className="store-appearance__content">
        {/* Section 1: General Information */}
        <div className="store-appearance__section">
          <div className="store-appearance__section-header">
            <span className="material-symbols-outlined">info</span>
            <h2 className="store-appearance__section-title">
              General Information
            </h2>
          </div>

          <div className="store-appearance__card">
            {/* Shop Name */}
            <div className="store-appearance__form-group">
              <label htmlFor="shop-name" className="store-appearance__label">
                Shop Name <span className="store-appearance__required">*</span>
              </label>
              <input
                type="text"
                id="shop-name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className="store-appearance__input"
                placeholder="Enter your shop name"
                required
              />
              <p className="store-appearance__help-text">
                This will be displayed in your store header and title
              </p>
            </div>

            {/* Shop Description */}
            <div className="store-appearance__form-group">
              <label
                htmlFor="shop-description"
                className="store-appearance__label"
              >
                Shop Description / Slogan
              </label>
              <textarea
                id="shop-description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                className="store-appearance__textarea"
                placeholder="Enter a catchy description or slogan for your shop"
                rows={4}
              />
              <p className="store-appearance__help-text">
                A brief description that captures your brand's essence (max 200
                characters)
              </p>
            </div>
          </div>
        </div>

        {/* Section 2: Branding & Assets */}
        <div className="store-appearance__section">
          <div className="store-appearance__section-header">
            <span className="material-symbols-outlined">palette</span>
            <h2 className="store-appearance__section-title">
              Branding & Assets
            </h2>
          </div>

          <div className="store-appearance__card">
            {/* Logo Upload */}
            <div className="store-appearance__form-group">
              <label className="store-appearance__label">
                <span className="material-symbols-outlined">image</span>
                Store Logo
              </label>
              <p className="store-appearance__help-text store-appearance__help-text--top">
                Recommended: 200x200px, PNG or JPG, max 5MB
              </p>

              <div className="store-appearance__upload-area">
                {/* Logo Preview */}
                <div className="store-appearance__preview store-appearance__preview--logo">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Logo preview"
                      className="store-appearance__preview-image"
                    />
                  ) : (
                    <div className="store-appearance__preview-placeholder">
                      <span className="material-symbols-outlined">store</span>
                      <p>No logo uploaded</p>
                    </div>
                  )}
                </div>

                {/* Logo Controls */}
                <div className="store-appearance__upload-controls">
                  <input
                    type="file"
                    id="logo-upload"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="store-appearance__file-input"
                  />
                  <label
                    htmlFor="logo-upload"
                    className="store-appearance__btn store-appearance__btn--upload"
                  >
                    <span className="material-symbols-outlined">upload</span>
                    {logoPreview ? "Change Logo" : "Upload Logo"}
                  </label>

                  {logoPreview && (
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      className="store-appearance__btn store-appearance__btn--remove"
                    >
                      <span className="material-symbols-outlined">delete</span>
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Banner Upload */}
            <div className="store-appearance__form-group">
              <label className="store-appearance__label">
                <span className="material-symbols-outlined">wallpaper</span>
                Store Banner
              </label>
              <p className="store-appearance__help-text store-appearance__help-text--top">
                Recommended: 1920x400px (3:1 ratio), PNG or JPG, max 10MB
              </p>

              <div className="store-appearance__upload-area">
                {/* Banner Preview */}
                <div className="store-appearance__preview store-appearance__preview--banner">
                  {bannerPreview ? (
                    <img
                      src={bannerPreview}
                      alt="Banner preview"
                      className="store-appearance__preview-image"
                    />
                  ) : (
                    <div className="store-appearance__preview-placeholder">
                      <span className="material-symbols-outlined">
                        panorama
                      </span>
                      <p>No banner uploaded</p>
                    </div>
                  )}
                </div>

                {/* Banner Controls */}
                <div className="store-appearance__upload-controls">
                  <input
                    type="file"
                    id="banner-upload"
                    accept="image/*"
                    onChange={handleBannerUpload}
                    className="store-appearance__file-input"
                  />
                  <label
                    htmlFor="banner-upload"
                    className="store-appearance__btn store-appearance__btn--upload"
                  >
                    <span className="material-symbols-outlined">upload</span>
                    {bannerPreview ? "Change Banner" : "Upload Banner"}
                  </label>

                  {bannerPreview && (
                    <button
                      type="button"
                      onClick={handleRemoveBanner}
                      className="store-appearance__btn store-appearance__btn--remove"
                    >
                      <span className="material-symbols-outlined">delete</span>
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Marketplace Card Banner Upload */}
            <div className="store-appearance__form-group">
              <label className="store-appearance__label">
                <span className="material-symbols-outlined">photo_library</span>
                Marketplace Card Banner
              </label>
              <p className="store-appearance__help-text store-appearance__help-text--top">
                Recommended: 1200x360px (approx 10:3), PNG or JPG, max 10MB
              </p>

              <div className="store-appearance__upload-area">
                <div className="store-appearance__preview store-appearance__preview--banner">
                  {marketplaceCardPreview ? (
                    <img
                      src={marketplaceCardPreview}
                      alt="Marketplace card preview"
                      className="store-appearance__preview-image"
                    />
                  ) : (
                    <div className="store-appearance__preview-placeholder">
                      <span className="material-symbols-outlined">
                        grid_view
                      </span>
                      <p>No marketplace card banner</p>
                    </div>
                  )}
                </div>

                <div className="store-appearance__upload-controls">
                  <input
                    type="file"
                    id="marketplace-card-upload"
                    accept="image/*"
                    onChange={handleMarketplaceCardUpload}
                    className="store-appearance__file-input"
                  />
                  <label
                    htmlFor="marketplace-card-upload"
                    className="store-appearance__btn store-appearance__btn--upload"
                  >
                    <span className="material-symbols-outlined">upload</span>
                    {marketplaceCardPreview ? "Change Image" : "Upload Image"}
                  </label>

                  {marketplaceCardPreview && (
                    <button
                      type="button"
                      onClick={handleRemoveMarketplaceCard}
                      className="store-appearance__btn store-appearance__btn--remove"
                    >
                      <span className="material-symbols-outlined">delete</span>
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="store-appearance__footer">
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="store-appearance__btn store-appearance__btn--primary"
        >
          {isSaving ? (
            <>
              <span className="material-symbols-outlined store-appearance__btn-spinner">
                progress_activity
              </span>
              Saving...
            </>
          ) : (
            <>
              <span className="material-symbols-outlined">save</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default Appearance;
