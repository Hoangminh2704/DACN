// src/features/admin/settings/general/Settings.tsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  getStoreSettings,
  updateStoreSettings,
} from "../../../../services/storeSettingsApi";
import "./Settings.scss";
import AdminLoading from "../../../../components/AdminLoading/AdminLoading";

const Settings: React.FC = () => {
  const storeId = localStorage.getItem("storeId") || "";
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [facebook, setFacebook] = useState("");
  const [instagram, setInstagram] = useState("");
  const [twitter, setTwitter] = useState("");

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
        setName(data.name || "");
        setDescription(data.description || "");
        setPhone(data.phone || "");
        setEmail(data.email || "");
        setAddress(data.address || "");

        // Parse social links
        if (data.socialLinks) {
          setFacebook(data.socialLinks.facebook || "");
          setInstagram(data.socialLinks.instagram || "");
          setTwitter(data.socialLinks.twitter || "");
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

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!name.trim()) {
      alert("Store name is required");
      return;
    }

    if (email && !isValidEmail(email)) {
      alert("Please enter a valid email address");
      return;
    }

    if (facebook && !isValidUrl(facebook)) {
      alert("Please enter a valid Facebook URL");
      return;
    }

    if (instagram && !isValidUrl(instagram)) {
      alert("Please enter a valid Instagram URL");
      return;
    }

    if (twitter && !isValidUrl(twitter)) {
      alert("Please enter a valid Twitter URL");
      return;
    }

    setSaving(true);

    try {
      const updateData = {
        name,
        description,
        phone: phone || undefined,
        email: email || undefined,
        address: address || undefined,
        socialLinks: {
          facebook: facebook || undefined,
          instagram: instagram || undefined,
          twitter: twitter || undefined,
        },
      };

      await updateStoreSettings(storeId, updateData);

      alert("✅ Settings updated successfully!");
    } catch (error) {
      console.error("Failed to update settings:", error);
      const err = error as { response?: { data?: { message?: string } } };
      alert(err.response?.data?.message || "Failed to update settings");
    } finally {
      setSaving(false);
    }
  };

  // Email validation
  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // URL validation
  const isValidUrl = (url: string): boolean => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  if (loading) {
    return (
      <AdminLoading
        message="Loading settings..."
        wrapperClassName="settings-page"
      />
    );
  }

  return (
    <div className="settings-page">
      <div className="page-header">
        <h1>
          <span className="material-symbols-outlined">settings</span>
          General Settings
        </h1>
        <p className="subtitle">
          Manage your store information and contact details
        </p>
      </div>

      {/* Quick Links Section */}
      <div className="quick-links-section">
        <h2>Cài Đặt Khác</h2>
        <div className="quick-links-grid">
          <button
            className="quick-link-card"
            onClick={() => navigate("/admin/settings/layout")}
          >
            <span className="material-symbols-outlined card-icon">
              dashboard_customize
            </span>
            <div className="card-content">
              <h3>Quản Lý Giao Diện</h3>
              <p>Chỉnh sửa thứ tự và hiển thị các phần trên trang web</p>
            </div>
            <span className="material-symbols-outlined arrow-icon">
              arrow_forward
            </span>
          </button>

          <button
            className="quick-link-card"
            onClick={() => navigate("/admin/appearance")}
          >
            <span className="material-symbols-outlined card-icon">palette</span>
            <div className="card-content">
              <h3>Giao Diện Cửa Hàng</h3>
              <p>Tùy chỉnh banner, logo và hình ảnh</p>
            </div>
            <span className="material-symbols-outlined arrow-icon">
              arrow_forward
            </span>
          </button>

          <button
            className="quick-link-card"
            onClick={() => navigate("/admin/policies")}
          >
            <span className="material-symbols-outlined card-icon">policy</span>
            <div className="card-content">
              <h3>Chính Sách</h3>
              <p>Quản lý chính sách vận chuyển, đổi trả</p>
            </div>
            <span className="material-symbols-outlined arrow-icon">
              arrow_forward
            </span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="settings-form">
        {/* Store Information */}
        <div className="form-section">
          <h2>Store Information</h2>

          <div className="form-group">
            <label htmlFor="name">
              Store Name <span className="required">*</span>
            </label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your store name"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Store Description</label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your store (shown in SEO)"
              rows={4}
            />
            <small className="hint">
              This description helps with search engine optimization
            </small>
          </div>
        </div>

        {/* Contact Information */}
        <div className="form-section">
          <h2>Contact Information</h2>

          <div className="form-group">
            <label htmlFor="phone">
              <span className="material-symbols-outlined">phone</span>
              Phone Number
            </label>
            <input
              type="tel"
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+84 xxx xxx xxx"
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">
              <span className="material-symbols-outlined">mail</span>
              Email Address
            </label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="contact@yourstore.com"
            />
          </div>

          <div className="form-group">
            <label htmlFor="address">
              <span className="material-symbols-outlined">location_on</span>
              Physical Address
            </label>
            <textarea
              id="address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="123 Main Street, District, City, Country"
              rows={3}
            />
          </div>
        </div>

        {/* Social Media Links */}
        <div className="form-section">
          <h2>Social Media</h2>
          <p className="section-description">
            Add your social media profiles to increase customer engagement
          </p>

          <div className="form-group">
            <label htmlFor="facebook">
              <svg
                className="social-icon"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
              Facebook
            </label>
            <input
              type="url"
              id="facebook"
              value={facebook}
              onChange={(e) => setFacebook(e.target.value)}
              placeholder="https://facebook.com/yourpage"
            />
          </div>

          <div className="form-group">
            <label htmlFor="instagram">
              <svg
                className="social-icon"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
              </svg>
              Instagram
            </label>
            <input
              type="url"
              id="instagram"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="https://instagram.com/yourprofile"
            />
          </div>

          <div className="form-group">
            <label htmlFor="twitter">
              <svg
                className="social-icon"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
              </svg>
              Twitter
            </label>
            <input
              type="url"
              id="twitter"
              value={twitter}
              onChange={(e) => setTwitter(e.target.value)}
              placeholder="https://twitter.com/yourhandle"
            />
          </div>
        </div>

        {/* Submit Button */}
        <div className="form-actions">
          <button type="submit" className="save-button" disabled={saving}>
            <span className="material-symbols-outlined">
              {saving ? "progress_activity" : "save"}
            </span>
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Settings;
