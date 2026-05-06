import React, { useState, useEffect } from "react";
import {
  ChevronUp,
  ChevronDown,
  Save,
  AlertCircle,
  CheckCircle,
  RotateCcw,
} from "lucide-react";
import "./LayoutManager.scss";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

interface LayoutSection {
  id: string;
  name: string;
  visible: boolean;
  order: number;
}

type PageType = "home" | "about";

// Section definitions for each page
const PAGE_SECTIONS: Record<PageType, LayoutSection[]> = {
  home: [
    { id: "slides", name: "Slides (Hero Slider)", visible: true, order: 1 },
    { id: "banner", name: "Banner", visible: true, order: 2 },
    { id: "product", name: "Product Showcase", visible: true, order: 3 },
    {
      id: "horizontalBanner",
      name: "Horizontal Banner",
      visible: true,
      order: 4,
    },
    {
      id: "bestSelling",
      name: "Best Selling Products",
      visible: true,
      order: 5,
    },
    { id: "discount", name: "Discount Section", visible: true, order: 6 },
    { id: "role", name: "Role/Team Section", visible: true, order: 7 },
  ],
  about: [
    { id: "aboutBanner", name: "About Banner", visible: true, order: 1 },
    { id: "aboutSystem", name: "About System", visible: true, order: 2 },
    { id: "aboutField", name: "Field Section", visible: true, order: 3 },
    { id: "aboutProcess", name: "Process Section", visible: true, order: 4 },
    { id: "aboutSlides", name: "About Slides", visible: true, order: 5 },
    { id: "discount", name: "Discount Section", visible: true, order: 6 },
    { id: "role", name: "Role/Team Section", visible: true, order: 7 },
  ],
};

const LayoutManager: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<PageType>("home");
  const [homeSections, setHomeSections] = useState<LayoutSection[]>(
    PAGE_SECTIONS.home
  );
  const [aboutSections, setAboutSections] = useState<LayoutSection[]>(
    PAGE_SECTIONS.about
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Get current sections based on selected page
  const sections = currentPage === "home" ? homeSections : aboutSections;
  const setSections =
    currentPage === "home" ? setHomeSections : setAboutSections;

  // Load configuration from API
  useEffect(() => {
    const fetchLayoutConfig = async () => {
      try {
        const storeId = localStorage.getItem("storeId");
        if (!storeId) {
          setError("Store ID not found");
          return;
        }

        // Fetch home layout
        const homeResponse = await fetch(
          `${API_BASE}/api/store/${storeId}/layout?page=home`
        );
        if (homeResponse.ok) {
          const homeData = await homeResponse.json();
          if (homeData.layoutConfig && Array.isArray(homeData.layoutConfig)) {
            setHomeSections(homeData.layoutConfig);
          }
        }

        // Fetch about layout
        const aboutResponse = await fetch(
          `${API_BASE}/api/store/${storeId}/layout?page=about`
        );
        if (aboutResponse.ok) {
          const aboutData = await aboutResponse.json();
          if (aboutData.layoutConfig && Array.isArray(aboutData.layoutConfig)) {
            setAboutSections(aboutData.layoutConfig);
          }
        }
      } catch (err) {
        console.error("Failed to load layout config:", err);
      }
    };

    fetchLayoutConfig();
  }, []);

  // Toggle visibility
  const toggleVisibility = (id: string) => {
    setSections(
      sections.map((s: LayoutSection) =>
        s.id === id ? { ...s, visible: !s.visible } : s
      )
    );
  };

  // Move section up
  const moveUp = (index: number) => {
    if (index === 0) return;

    const newSections = [...sections];
    [newSections[index - 1], newSections[index]] = [
      newSections[index],
      newSections[index - 1],
    ];

    // Update order numbers
    newSections.forEach((section: LayoutSection, idx: number) => {
      section.order = idx + 1;
    });

    setSections(newSections);
  };

  // Move section down
  const moveDown = (index: number) => {
    if (index === sections.length - 1) return;

    const newSections = [...sections];
    [newSections[index], newSections[index + 1]] = [
      newSections[index + 1],
      newSections[index],
    ];

    // Update order numbers
    newSections.forEach((section: LayoutSection, idx: number) => {
      section.order = idx + 1;
    });

    setSections(newSections);
  };

  // Save to API
  const handleSave = async () => {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const storeId = localStorage.getItem("storeId");
      const token = localStorage.getItem("auth_token");

      console.log("🔄 Saving layout...", {
        storeId,
        token: token ? "exists" : "missing",
        currentPage,
        sections,
      });

      if (!storeId || !token) {
        setError("Missing authentication credentials");
        return;
      }

      const response = await fetch(
        `${API_BASE}/api/store/${storeId}/layout?page=${currentPage}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ layoutConfig: sections }),
        }
      );

      const data = await response.json();
      console.log("📥 Response:", response.status, data);

      if (!response.ok) {
        throw new Error(data.message || "Failed to save layout");
      }

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error("❌ Save error:", err);
      setError(err instanceof Error ? err.message : "Failed to save layout");
    } finally {
      setLoading(false);
    }
  };

  // Reset to default
  const handleReset = () => {
    const confirmReset = window.confirm(
      `Bạn có chắc muốn reset "${
        currentPage === "home" ? "Trang Chủ" : "Trang Giới Thiệu"
      }" về mặc định?\n\nTất cả thay đổi sẽ bị mất.`
    );

    if (confirmReset) {
      setSections([...PAGE_SECTIONS[currentPage]]);
      setSuccess(false);
      setError(null);
    }
  };

  return (
    <div className="layout-manager-container">
      {/* Header */}
      <div className="layout-header">
        <h1 className="header-title">Quản Lý Giao Diện</h1>
        <p className="header-subtitle">
          Chỉnh sửa thứ tự và hiển thị các phần trên trang web của bạn
        </p>
      </div>

      {/* Page Tabs */}
      <div className="page-tabs">
        <button
          className={`tab-button ${currentPage === "home" ? "active" : ""}`}
          onClick={() => setCurrentPage("home")}
        >
          Trang Chủ (Homepage)
        </button>
        <button
          className={`tab-button ${currentPage === "about" ? "active" : ""}`}
          onClick={() => setCurrentPage("about")}
        >
          Giới Thiệu (About)
        </button>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="alert alert-error">
          <AlertCircle className="alert-icon" />
          <span>{error}</span>
        </div>
      )}

      {/* Success Alert */}
      {success && (
        <div className="alert alert-success">
          <CheckCircle className="alert-icon" />
          <span>Lưu thành công!</span>
        </div>
      )}

      {/* Sections List */}
      <div className="sections-list">
        {sections.map((section: LayoutSection, index: number) => (
          <div
            key={section.id}
            className={`section-card ${
              section.visible ? "section-visible" : "section-hidden"
            }`}
          >
            <div className="section-content">
              <div className="section-info">
                <div className="section-order">#{section.order}</div>
                <div className="section-details">
                  <div className="section-name">{section.name}</div>
                  <div className="section-id">{section.id}</div>
                </div>
              </div>

              <div className="section-controls">
                {/* Toggle Switch */}
                <div
                  className={`toggle-switch ${section.visible ? "active" : ""}`}
                  onClick={() => toggleVisibility(section.id)}
                >
                  <div className="toggle-slider" />
                </div>

                {/* Move Up Button */}
                <button
                  className="move-button"
                  onClick={() => moveUp(index)}
                  disabled={index === 0}
                  title="Di chuyển lên"
                >
                  <ChevronUp />
                </button>

                {/* Move Down Button */}
                <button
                  className="move-button"
                  onClick={() => moveDown(index)}
                  disabled={index === sections.length - 1}
                  title="Di chuyển xuống"
                >
                  <ChevronDown />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="save-section">
        <button
          className="reset-button"
          onClick={handleReset}
          disabled={loading}
          title="Reset về mặc định"
        >
          <RotateCcw />
          Reset Mặc Định
        </button>
        <button className="save-button" onClick={handleSave} disabled={loading}>
          <Save />
          {loading ? "Đang lưu..." : "Lưu Thay Đổi"}
        </button>
      </div>

      {/* Instructions */}
      <div className="instructions-box">
        <div className="instructions-title">Hướng Dẫn Sử Dụng</div>
        <ul className="instructions-list">
          <li>Sử dụng công tắc để ẩn/hiện các phần</li>
          <li>Sử dụng nút mũi tên để thay đổi thứ tự các phần</li>
          <li>Nhấn "Lưu Thay Đổi" để áp dụng cấu hình</li>
          <li>Nhấn "Reset Mặc Định" để khôi phục về cấu hình ban đầu</li>
          <li>Thay đổi sẽ được hiển thị ngay lập tức trên trang web</li>
          <li>Bạn có thể chỉnh sửa riêng cho Trang Chủ và Trang Giới Thiệu</li>
        </ul>
      </div>
    </div>
  );
};

export default LayoutManager;
