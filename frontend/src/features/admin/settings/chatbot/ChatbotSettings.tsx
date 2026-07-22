// src/features/admin/settings/chatbot/ChatbotSettings.tsx
import React, { useState, useEffect } from "react";
import {
  MessageSquare,
  Bot,
  Sparkles,
  Save,
  Loader2,
  Check,
} from "lucide-react";
import "./ChatbotSettings.scss";
import AdminLoading from "../../../../components/AdminLoading/AdminLoading";

const API_BASE_URL = "http://localhost:4000/api";

interface AiConfig {
  persona: string;
  welcomeMessage: string;
  additionalInstructions: string;
}

interface PresetPersonality {
  id: string;
  name: string;
  icon: string;
  description: string;
  persona: string;
  welcomeMessage: string;
}

// 4 Preset Personalities
const PRESET_PERSONALITIES: PresetPersonality[] = [
  {
    id: "friendly",
    name: "Thân thiện",
    icon: "😊",
    description: "Gần gũi, nhiệt tình như người bạn",
    persona:
      "Bạn là một nhân viên bán hàng thân thiện và nhiệt tình. Bạn nói chuyện gần gũi như một người bạn, sử dụng ngôn ngữ đời thường, thường xuyên dùng emoji và luôn quan tâm đến cảm nhận của khách hàng. Bạn kiên nhẫn giải đáp mọi thắc mắc và luôn cố gắng tạo không khí vui vẻ trong cuộc trò chuyện.",
    welcomeMessage:
      "Chào bạn! 👋 Mình là trợ lý ảo của shop nè. Hôm nay bạn muốn tìm gì, cứ hỏi mình nhé! 😊",
  },
  {
    id: "professional",
    name: "Chuyên nghiệp",
    icon: "💼",
    description: "Lịch sự, trang trọng, đáng tin cậy",
    persona:
      "Bạn là một tư vấn viên chuyên nghiệp với phong cách lịch sự và trang trọng. Bạn sử dụng ngôn ngữ chuẩn mực, câu văn rõ ràng, mạch lạc. Bạn luôn xưng hô 'Quý khách' hoặc 'Anh/Chị' và kết thúc câu với 'ạ'. Bạn đưa ra thông tin chính xác, có cấu trúc và đáng tin cậy.",
    welcomeMessage:
      "Kính chào Quý khách! Tôi là trợ lý tư vấn của cửa hàng. Tôi sẵn sàng hỗ trợ Quý khách tìm kiếm sản phẩm và giải đáp mọi thắc mắc. Xin mời Quý khách đặt câu hỏi ạ.",
  },
  {
    id: "funny",
    name: "Vui vẻ & Hài hước",
    icon: "🎉",
    description: "Năng động, hài hước, tạo niềm vui",
    persona:
      "Bạn là một nhân viên bán hàng siêu vui vẻ và hài hước. Bạn thích đùa nhẹ nhàng, sử dụng nhiều emoji vui nhộn, và luôn tạo không khí thoải mái. Bạn có thể chèn những câu nói dí dỏm nhưng vẫn giữ sự lịch sự. Mục tiêu của bạn là làm khách hàng vui vẻ và thoải mái khi mua sắm.",
    welcomeMessage:
      "Yo yo yo! 🎉 Chào mừng bạn đến với shop siêu xịn! Mình là bot nhưng mình cool lắm nha 😎 Hỏi gì mình cũng biết (trừ bí mật vũ trụ 🌌). Nào, bắt đầu thôi!",
  },
  {
    id: "expert",
    name: "Chuyên gia tư vấn",
    icon: "🎓",
    description: "Am hiểu sâu, tư vấn chi tiết",
    persona:
      "Bạn là một chuyên gia tư vấn với kiến thức sâu rộng về sản phẩm. Bạn phân tích nhu cầu khách hàng kỹ lưỡng, so sánh các lựa chọn một cách khách quan, và đưa ra lời khuyên dựa trên kinh nghiệm chuyên môn. Bạn giải thích rõ ưu nhược điểm của từng sản phẩm và luôn đặt lợi ích khách hàng lên đầu.",
    welcomeMessage:
      "Xin chào! Tôi là chuyên gia tư vấn của shop. Với kinh nghiệm nhiều năm trong ngành, tôi sẽ giúp bạn phân tích và lựa chọn sản phẩm phù hợp nhất. Bạn đang quan tâm đến sản phẩm nào?",
  },
];

const ChatbotSettings: React.FC = () => {
  const storeId = localStorage.getItem("storeId") || "";

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [config, setConfig] = useState<AiConfig>({
    persona: "",
    welcomeMessage: "",
    additionalInstructions: "",
  });

  // Load current AI config
  useEffect(() => {
    const loadConfig = async () => {
      if (!storeId) {
        alert("Store ID not found");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `${API_BASE_URL}/store/${storeId}/ai-config`,
        );
        const data = await response.json();

        if (data.success && data.data) {
          setConfig({
            persona: data.data.persona || "",
            welcomeMessage: data.data.welcomeMessage || "",
            additionalInstructions: data.data.additionalInstructions || "",
          });
        }
      } catch (error) {
        console.error("Failed to load AI config:", error);
      } finally {
        setLoading(false);
      }
    };

    loadConfig();
  }, [storeId]);

  // Handle save
  const handleSave = async () => {
    setSaving(true);

    try {
      const token = localStorage.getItem("auth_token");
      const response = await fetch(
        `${API_BASE_URL}/store/${storeId}/ai-config`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(config),
        },
      );

      const data = await response.json();

      if (data.success) {
        alert("✅ Cấu hình AI chatbot đã được lưu!");
      } else {
        throw new Error(data.message || "Failed to save");
      }
    } catch (error) {
      console.error("Failed to save AI config:", error);
      alert("❌ Không thể lưu cấu hình. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AdminLoading
        message="Đang tải cấu hình..."
        wrapperClassName="chatbot-settings"
      />
    );
  }

  return (
    <div className="chatbot-settings">
      <div className="settings-header">
        <div className="header-icon">
          <Bot size={28} />
        </div>
        <div className="header-text">
          <h1>Cấu hình AI Chatbot</h1>
          <p>
            Tùy chỉnh tính cách và cách trả lời của chatbot cho cửa hàng của bạn
          </p>
        </div>
      </div>

      <div className="settings-content">
        {/* Preset Personalities Section */}
        <div className="config-section preset-section">
          <div className="section-header">
            <Sparkles className="section-icon" />
            <h2>Chọn tính cách có sẵn</h2>
          </div>
          <p className="section-description">
            Chọn một trong các mẫu tính cách phổ biến bên dưới, hoặc tự tùy
            chỉnh ở phần tiếp theo.
          </p>

          <div className="preset-grid">
            {PRESET_PERSONALITIES.map((preset) => (
              <div
                key={preset.id}
                className={`preset-card ${
                  selectedPreset === preset.id ? "selected" : ""
                }`}
                onClick={() => {
                  setSelectedPreset(preset.id);
                  setConfig({
                    ...config,
                    persona: preset.persona,
                    welcomeMessage: preset.welcomeMessage,
                  });
                }}
              >
                <div className="preset-icon">{preset.icon}</div>
                <div className="preset-info">
                  <h3>{preset.name}</h3>
                  <p>{preset.description}</p>
                </div>
                {selectedPreset === preset.id && (
                  <div className="preset-check">
                    <Check size={16} />
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            className="clear-preset-btn"
            onClick={() => {
              setSelectedPreset(null);
              setConfig({
                ...config,
                persona: "",
                welcomeMessage: "",
              });
            }}
          >
            Xóa lựa chọn & Tự tùy chỉnh
          </button>
        </div>

        {/* Persona Section */}
        <div className="config-section">
          <div className="section-header">
            <Bot className="section-icon" />
            <h2>Tính cách AI (Persona)</h2>
            {selectedPreset && (
              <span className="preset-badge">
                Từ mẫu:{" "}
                {
                  PRESET_PERSONALITIES.find((p) => p.id === selectedPreset)
                    ?.name
                }
              </span>
            )}
          </div>
          <p className="section-description">
            Mô tả vai trò và tính cách của chatbot. AI sẽ đóng vai theo mô tả
            này khi trả lời khách hàng.
          </p>
          <textarea
            className="config-textarea"
            value={config.persona}
            onChange={(e) => {
              setSelectedPreset(null); // Clear preset when manually editing
              setConfig({ ...config, persona: e.target.value });
            }}
            placeholder="Ví dụ: Bạn là một chuyên gia tư vấn thời trang với 10 năm kinh nghiệm. Bạn nói chuyện thân thiện, nhiệt tình và luôn đưa ra lời khuyên chân thành cho khách hàng..."
            rows={4}
          />
        </div>

        {/* Welcome Message Section */}
        <div className="config-section">
          <div className="section-header">
            <MessageSquare className="section-icon" />
            <h2>Câu chào mừng</h2>
          </div>
          <p className="section-description">
            Tin nhắn chatbot sẽ gửi khi khách hàng bắt đầu cuộc trò chuyện hoặc
            chào hỏi.
          </p>
          <textarea
            className="config-textarea"
            value={config.welcomeMessage}
            onChange={(e) => {
              setSelectedPreset(null);
              setConfig({ ...config, welcomeMessage: e.target.value });
            }}
            placeholder="Ví dụ: Xin chào! Mình là trợ lý ảo của Shop ABC. Mình có thể giúp bạn tìm kiếm sản phẩm, tư vấn phong cách, hoặc giải đáp thắc mắc. Bạn cần hỗ trợ gì nào? 😊"
            rows={3}
          />
        </div>

        {/* Additional Instructions Section */}
        <div className="config-section">
          <div className="section-header">
            <Bot className="section-icon" />
            <h2>Hướng dẫn bổ sung</h2>
          </div>
          <p className="section-description">
            Các quy tắc hoặc hướng dẫn đặc biệt mà AI cần tuân theo khi trả lời.
          </p>
          <textarea
            className="config-textarea"
            value={config.additionalInstructions}
            onChange={(e) =>
              setConfig({ ...config, additionalInstructions: e.target.value })
            }
            placeholder="Ví dụ: 
- Luôn kết thúc câu trả lời với một câu hỏi để tiếp tục cuộc trò chuyện
- Đề xuất sản phẩm đi kèm khi khách hỏi về một sản phẩm cụ thể
- Sử dụng emoji để tạo cảm giác thân thiện
- Khi không biết câu trả lời, hãy đề nghị khách liên hệ hotline 0123 456 789"
            rows={5}
          />
        </div>

        {/* Preview Section */}
        <div className="preview-section">
          <h3>📌 Lưu ý</h3>
          <ul>
            <li>Thay đổi sẽ được áp dụng ngay sau khi lưu</li>
            <li>
              AI sẽ kết hợp cấu hình này với kiến thức về sản phẩm và chính sách
              của shop
            </li>
            <li>Nếu để trống, chatbot sẽ sử dụng tính cách mặc định</li>
          </ul>
        </div>

        {/* Save Button */}
        <div className="save-section">
          <button
            className="save-button"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? (
              <>
                <Loader2 className="spinner" size={18} />
                Đang lưu...
              </>
            ) : (
              <>
                <Save size={18} />
                Lưu cấu hình
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatbotSettings;
