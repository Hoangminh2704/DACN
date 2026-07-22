import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { completeProfile } from "../../../../services/customerApi";
import type { ProfileUpdateData, WelcomeVoucher } from "../../../../types/customer";
import {
  GENDER_OPTIONS,
  OCCUPATION_OPTIONS,
  INTEREST_OPTIONS,
} from "../../../../types/customer";
import "./ProfileCompletionModal.scss";

interface ProfileCompletionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete?: () => void;
}

const ProfileCompletionModal: React.FC<ProfileCompletionModalProps> = ({
  isOpen,
  onClose,
  onComplete,
}) => {
  const navigate = useNavigate();
  const [step, setStep] = useState<"welcome" | "form" | "success">("welcome");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [voucher, setVoucher] = useState<WelcomeVoucher | null>(null);

  const [formData, setFormData] = useState<ProfileUpdateData>({
    fullName: "",
    phone: "",
    gender: null,
    dateOfBirth: null,
    occupation: null,
    interests: [],
  });

  useEffect(() => {
    if (isOpen) {
      setStep("welcome");
      setMessage(null);
      setVoucher(null);
      setFormData({
        fullName: "",
        phone: "",
        gender: null,
        dateOfBirth: null,
        occupation: null,
        interests: [],
      });
    }
  }, [isOpen]);

  const handleInterestToggle = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      interests: prev.interests?.includes(value)
        ? prev.interests.filter((i) => i !== value)
        : [...(prev.interests || []), value],
    }));
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value === "" ? null : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const response = await completeProfile(formData);

      if (response.success && response.voucher) {
        setVoucher(response.voucher);
        setStep("success");
        if (onComplete) {
          onComplete();
        }
      } else {
        setMessage({
          type: "error",
          text: response.error || "Có lỗi xảy ra. Vui lòng thử lại.",
        });
      }
    } catch (error) {
      console.error("Error completing profile:", error);
      setMessage({
        type: "error",
        text: "Có lỗi xảy ra. Vui lòng thử lại.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoToProfile = () => {
    onClose();
    navigate("/customer/profile");
  };

  const handleSkip = () => {
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="profile-modal-overlay" onClick={onClose}>
      <div className="profile-modal" onClick={(e) => e.stopPropagation()}>
        {/* Close button */}
        <button className="profile-modal__close" onClick={onClose}>
          <span className="material-symbols-outlined">close</span>
        </button>

        {/* Step 1: Welcome */}
        {step === "welcome" && (
          <div className="profile-modal__welcome">
            <div className="profile-modal__icon">🎁</div>
            <h2 className="profile-modal__title">Món quà chào mừng bạn mới!</h2>
            <p className="profile-modal__text">
              Chào mừng bạn đến với <strong>ShopSphere</strong>! Để chúng mình
              có thể hiểu bạn hơn và đưa ra những gợi ý mua sắm "chuẩn gu"
              nhất, hãy dành <strong>30 giây</strong> hoàn thiện hồ sơ cá nhân
              nhé.
            </p>

            <div className="profile-modal__reward">
              <span className="material-symbols-outlined">card_giftcard</span>
              <div>
                <strong>Phần thưởng:</strong> Nhận ngay{" "}
                <span className="highlight">Voucher giảm giá 10%</span> cho
                đơn hàng đầu tiên!
              </div>
            </div>

            <div className="profile-modal__actions">
              <button
                className="profile-modal__btn profile-modal__btn--primary"
                onClick={() => setStep("form")}
              >
                Hoàn thiện hồ sơ ngay
              </button>
              <button
                className="profile-modal__btn profile-modal__btn--secondary"
                onClick={handleSkip}
              >
                Để sau
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Form */}
        {step === "form" && (
          <div className="profile-modal__form-wrapper">
            <h2 className="profile-modal__title">Hoàn thiện hồ sơ</h2>
            <p className="profile-modal__subtitle">
              Nhận voucher 10% ngay khi hoàn tất!
            </p>

            <form className="profile-modal__form" onSubmit={handleSubmit}>
              {/* Full Name */}
              <div className="profile-modal__field">
                <label>
                  Họ và tên <span className="required">*</span>
                </label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  placeholder="Nhập họ và tên"
                  required
                />
              </div>

              {/* Phone */}
              <div className="profile-modal__field">
                <label>
                  Số điện thoại <span className="required">*</span>
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="Nhập số điện thoại"
                  pattern="[0-9]{10,11}"
                  required
                />
              </div>

              {/* Gender */}
              <div className="profile-modal__field">
                <label>Giới tính</label>
                <select
                  name="gender"
                  value={formData.gender || ""}
                  onChange={handleInputChange}
                  aria-label="Chọn giới tính"
                >
                  <option value="">Chọn giới tính</option>
                  {GENDER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Occupation */}
              <div className="profile-modal__field">
                <label>Nghề nghiệp</label>
                <select
                  name="occupation"
                  value={formData.occupation || ""}
                  onChange={handleInputChange}
                  aria-label="Chọn nghề nghiệp"
                >
                  <option value="">Chọn nghề nghiệp</option>
                  {OCCUPATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Interests */}
              <div className="profile-modal__field">
                <label>Sở thích (chọn nhiều)</label>
                <div className="profile-modal__interests">
                  {INTEREST_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`profile-modal__interest-tag ${
                        formData.interests?.includes(opt.value) ? "selected" : ""
                      }`}
                      onClick={() => handleInterestToggle(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date of Birth */}
              <div className="profile-modal__field">
                <label>Ngày sinh</label>
                <input
                  type="date"
                  name="dateOfBirth"
                  value={formData.dateOfBirth || ""}
                  onChange={handleInputChange}
                  max={new Date().toISOString().split("T")[0]}
                  aria-label="Ngày sinh"
                />
              </div>

              {/* Message */}
              {message && (
                <div className={`profile-modal__message profile-modal__message--${message.type}`}>
                  {message.text}
                </div>
              )}

              {/* Actions */}
              <div className="profile-modal__form-actions">
                <button
                  type="button"
                  className="profile-modal__btn profile-modal__btn--secondary"
                  onClick={() => setStep("welcome")}
                >
                  Quay lại
                </button>
                <button
                  type="submit"
                  className="profile-modal__btn profile-modal__btn--primary"
                  disabled={loading}
                >
                  {loading ? "Đang lưu..." : "Hoàn tất & Nhận voucher"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Step 3: Success */}
        {step === "success" && voucher && (
          <div className="profile-modal__success">
            <div className="profile-modal__icon">🎉</div>
            <h2 className="profile-modal__title">Chúc mừng bạn!</h2>
            <p className="profile-modal__text">
              Bạn đã hoàn tất hồ sơ thành công. Hãy sử dụng mã voucher bên
              dưới để nhận ưu đãi cho đơn hàng đầu tiên!
            </p>

            <div className="profile-modal__voucher">
              <div className="profile-modal__voucher-header">
                <span className="material-symbols-outlined">local_offer</span>
                <span>Voucher của bạn</span>
              </div>
              <div className="profile-modal__voucher-code">{voucher.code}</div>
              <div className="profile-modal__voucher-discount">
                Giảm <strong>{voucher.discountPercent}%</strong>
              </div>
              <div className="profile-modal__voucher-info">
                Đơn tối thiểu: {voucher.minOrderAmount.toLocaleString("vi-VN")}đ
              </div>
              {voucher.expiresAt && (
                <div className="profile-modal__voucher-expires">
                  Hết hạn: {new Date(voucher.expiresAt).toLocaleDateString("vi-VN")}
                </div>
              )}
            </div>

            <div className="profile-modal__actions">
              <button
                className="profile-modal__btn profile-modal__btn--primary"
                onClick={handleGoToProfile}
              >
                Xem hồ sơ của tôi
              </button>
              <button
                className="profile-modal__btn profile-modal__btn--secondary"
                onClick={onClose}
              >
                Tiếp tục mua sắm
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfileCompletionModal;
