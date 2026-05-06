import React, { useState, useEffect } from "react";
import { ChevronUp, ChevronDown, Save, Loader2 } from "lucide-react";

interface LayoutSection {
  id: string;
  visible: boolean;
  order: number;
}

const LayoutManager: React.FC = () => {
  const storeId = localStorage.getItem("storeId") || "";
  const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

  const [sections, setSections] = useState<LayoutSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");

  // Section name mapping for display
  const sectionNames: Record<string, string> = {
    "hero-banner": "🎨 Hero Banner",
    "new-arrivals": "🆕 Sản phẩm mới",
    "featured-products": "⭐ Sản phẩm nổi bật",
    "blog-section": "📝 Blog Section",
    "category-showcase": "📂 Danh mục nổi bật",
    "promotional-banner": "🎉 Banner khuyến mãi",
    "testimonials": "💬 Đánh giá khách hàng",
    "newsletter": "📧 Đăng ký nhận tin",
  };

  // Load current layout configuration
  useEffect(() => {
    const loadLayout = async () => {
      if (!storeId) {
        setError("Store ID không tồn tại");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_BASE}/api/store/${storeId}/layout`);
        const data = await response.json();

        if (data.success && Array.isArray(data.data)) {
          // Sort by order
          const sortedSections = data.data.sort(
            (a: LayoutSection, b: LayoutSection) => a.order - b.order
          );
          setSections(sortedSections);
        } else {
          setError("Không thể tải cấu hình layout");
        }
      } catch (err) {
        console.error("Failed to load layout:", err);
        setError("Lỗi khi tải cấu hình layout");
      } finally {
        setLoading(false);
      }
    };

    loadLayout();
  }, [storeId, API_BASE]);

  // Toggle section visibility
  const toggleVisibility = (id: string) => {
    setSections(
      sections.map((section) =>
        section.id === id ? { ...section, visible: !section.visible } : section
      )
    );
  };

  // Move section up
  const moveUp = (index: number) => {
    if (index === 0) return; // Already at top

    const newSections = [...sections];
    // Swap with previous item
    [newSections[index - 1], newSections[index]] = [
      newSections[index],
      newSections[index - 1],
    ];

    // Update order numbers
    newSections.forEach((section, idx) => {
      section.order = idx + 1;
    });

    setSections(newSections);
  };

  // Move section down
  const moveDown = (index: number) => {
    if (index === sections.length - 1) return; // Already at bottom

    const newSections = [...sections];
    // Swap with next item
    [newSections[index], newSections[index + 1]] = [
      newSections[index + 1],
      newSections[index],
    ];

    // Update order numbers
    newSections.forEach((section, idx) => {
      section.order = idx + 1;
    });

    setSections(newSections);
  };

  // Save layout configuration
  const handleSave = async () => {
    if (!storeId) {
      setError("Store ID không tồn tại");
      return;
    }

    setSaving(true);
    setError("");
    setSuccessMessage("");

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setError("Vui lòng đăng nhập để tiếp tục");
        setSaving(false);
        return;
      }

      const response = await fetch(`${API_BASE}/api/store/${storeId}/layout`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(sections),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSuccessMessage("✅ Lưu cấu hình thành công!");
        setTimeout(() => setSuccessMessage(""), 3000);
      } else {
        setError(data.message || "Không thể lưu cấu hình");
      }
    } catch (err) {
      console.error("Failed to save layout:", err);
      setError("Lỗi khi lưu cấu hình layout");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="ml-2 text-gray-600">Đang tải...</span>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Quản lý Layout Trang Chủ
        </h1>
        <p className="text-gray-600">
          Sắp xếp và bật/tắt các section hiển thị trên trang chủ
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          ⚠️ {error}
        </div>
      )}

      {/* Success Message */}
      {successMessage && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
          {successMessage}
        </div>
      )}

      {/* Sections List */}
      <div className="space-y-3 mb-6">
        {sections.map((section, index) => (
          <div
            key={section.id}
            className={`bg-white border rounded-lg p-4 shadow-sm transition-all ${
              section.visible
                ? "border-blue-200 bg-blue-50"
                : "border-gray-200 bg-gray-50"
            }`}
          >
            <div className="flex items-center justify-between">
              {/* Section Info */}
              <div className="flex items-center space-x-4 flex-1">
                <div className="flex items-center justify-center w-10 h-10 bg-gray-200 rounded-full text-sm font-semibold text-gray-700">
                  {index + 1}
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">
                    {sectionNames[section.id] || section.id}
                  </h3>
                  <p className="text-sm text-gray-500">ID: {section.id}</p>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center space-x-2">
                {/* Toggle Switch */}
                <button
                  onClick={() => toggleVisibility(section.id)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                    section.visible ? "bg-blue-600" : "bg-gray-300"
                  }`}
                  aria-label={`Toggle ${section.id} visibility`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      section.visible ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>

                {/* Up Button */}
                <button
                  onClick={() => moveUp(index)}
                  disabled={index === 0}
                  className={`p-2 rounded-lg transition-colors ${
                    index === 0
                      ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                      : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"
                  }`}
                  aria-label="Move up"
                >
                  <ChevronUp className="w-5 h-5" />
                </button>

                {/* Down Button */}
                <button
                  onClick={() => moveDown(index)}
                  disabled={index === sections.length - 1}
                  className={`p-2 rounded-lg transition-colors ${
                    index === sections.length - 1
                      ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                      : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"
                  }`}
                  aria-label="Move down"
                >
                  <ChevronDown className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-semibold transition-colors ${
            saving
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-blue-600 hover:bg-blue-700 text-white"
          }`}
        >
          {saving ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Đang lưu...</span>
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              <span>Lưu cấu hình</span>
            </>
          )}
        </button>
      </div>

      {/* Instructions */}
      <div className="mt-8 p-4 bg-gray-50 border border-gray-200 rounded-lg">
        <h4 className="font-semibold text-gray-900 mb-2">📖 Hướng dẫn:</h4>
        <ul className="text-sm text-gray-600 space-y-1">
          <li>• Sử dụng toggle để bật/tắt hiển thị section</li>
          <li>• Nhấn nút mũi tên lên/xuống để thay đổi thứ tự</li>
          <li>• Nhấn "Lưu cấu hình" để áp dụng thay đổi</li>
          <li>• Section được tắt sẽ không hiển thị trên trang chủ</li>
        </ul>
      </div>
    </div>
  );
};

export default LayoutManager;
