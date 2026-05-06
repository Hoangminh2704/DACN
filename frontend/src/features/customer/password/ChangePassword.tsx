import React, { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { changePassword } from "../../../services/customerApi";
import type { PasswordChangeData } from "../../../types/customer";
import "./ChangePassword.scss";

const ChangePassword: React.FC = () => {
  const [formData, setFormData] = useState<PasswordChangeData>({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  // Re-ensure no-header-padding class (in case MyOrders removed it)
  useEffect(() => {
    document.body.classList.add("no-header-padding");
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
    setSuccess(null);
  };

  const toggleShowPassword = (field: "current" | "new" | "confirm") => {
    setShowPasswords((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const validatePassword = (): string | null => {
    if (
      !formData.currentPassword ||
      !formData.newPassword ||
      !formData.confirmPassword
    ) {
      return "Vui lòng điền đầy đủ thông tin";
    }

    if (formData.newPassword.length < 6) {
      return "Mật khẩu mới phải có ít nhất 6 ký tự";
    }

    if (formData.newPassword === formData.currentPassword) {
      return "Mật khẩu mới phải khác mật khẩu hiện tại";
    }

    if (formData.newPassword !== formData.confirmPassword) {
      return "Mật khẩu xác nhận không khớp";
    }

    return null;
  };

  const getPasswordStrength = (password: string): string => {
    if (!password) return "";
    if (password.length < 6) return "weak";
    if (password.length < 10) return "medium";
    if (
      password.length >= 10 &&
      /[A-Z]/.test(password) &&
      /[a-z]/.test(password) &&
      /[0-9]/.test(password)
    ) {
      return "strong";
    }
    return "medium";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const validationError = validatePassword();
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setLoading(true);
      const response = await changePassword(formData);

      if (response.success) {
        setSuccess("Đổi mật khẩu thành công!");
        setFormData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
      } else {
        setError(response.error || "Đổi mật khẩu thất bại");
      }
    } catch (err) {
      console.error("Error changing password:", err);
      setError("Có lỗi xảy ra khi đổi mật khẩu");
    } finally {
      setLoading(false);
    }
  };

  const passwordStrength = getPasswordStrength(formData.newPassword);

  return (
    <>
      <Helmet>
        <title>Đổi Mật Khẩu | ShopSphere - Bảo mật tài khoản</title>
        <meta name="description" content="Thay đổi mật khẩu tài khoản ShopSphere của bạn để tăng cường bảo mật." />
      </Helmet>
      <div className="change-password">
      <div className="change-password__header">
        <h1>Đổi mật khẩu</h1>
        <p>
          Để bảo mật tài khoản, vui lòng không chia sẻ mật khẩu cho người khác
        </p>
      </div>

      <form className="change-password__form" onSubmit={handleSubmit}>
        {error && <div className="change-password__error">{error}</div>}
        {success && <div className="change-password__success">{success}</div>}

        {/* Current Password */}
        <div className="change-password__form-group">
          <label htmlFor="currentPassword">
            Mật khẩu hiện tại <span className="required">*</span>
          </label>
          <div className="change-password__input-wrapper">
            <input
              type={showPasswords.current ? "text" : "password"}
              id="currentPassword"
              name="currentPassword"
              value={formData.currentPassword}
              onChange={handleChange}
              placeholder="Nhập mật khẩu hiện tại"
              required
            />
            <button
              type="button"
              className="change-password__toggle-btn"
              onClick={() => toggleShowPassword("current")}
              aria-label="Toggle password visibility"
            >
              <span className="material-symbols-outlined">
                {showPasswords.current ? "visibility_off" : "visibility"}
              </span>
            </button>
          </div>
        </div>

        {/* New Password */}
        <div className="change-password__form-group">
          <label htmlFor="newPassword">
            Mật khẩu mới <span className="required">*</span>
          </label>
          <div className="change-password__input-wrapper">
            <input
              type={showPasswords.new ? "text" : "password"}
              id="newPassword"
              name="newPassword"
              value={formData.newPassword}
              onChange={handleChange}
              placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
              required
              minLength={6}
            />
            <button
              type="button"
              className="change-password__toggle-btn"
              onClick={() => toggleShowPassword("new")}
              aria-label="Toggle password visibility"
            >
              <span className="material-symbols-outlined">
                {showPasswords.new ? "visibility_off" : "visibility"}
              </span>
            </button>
          </div>
          {formData.newPassword && (
            <div className="change-password__strength">
              <div className="change-password__strength-label">
                Độ mạnh mật khẩu:
              </div>
              <div
                className={`change-password__strength-bar change-password__strength-bar--${passwordStrength}`}
              >
                <div className="change-password__strength-fill" />
              </div>
              <div
                className={`change-password__strength-text change-password__strength-text--${passwordStrength}`}
              >
                {passwordStrength === "weak" && "Yếu"}
                {passwordStrength === "medium" && "Trung bình"}
                {passwordStrength === "strong" && "Mạnh"}
              </div>
            </div>
          )}
        </div>

        {/* Confirm Password */}
        <div className="change-password__form-group">
          <label htmlFor="confirmPassword">
            Xác nhận mật khẩu mới <span className="required">*</span>
          </label>
          <div className="change-password__input-wrapper">
            <input
              type={showPasswords.confirm ? "text" : "password"}
              id="confirmPassword"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="Nhập lại mật khẩu mới"
              required
            />
            <button
              type="button"
              className="change-password__toggle-btn"
              onClick={() => toggleShowPassword("confirm")}
              aria-label="Toggle password visibility"
            >
              <span className="material-symbols-outlined">
                {showPasswords.confirm ? "visibility_off" : "visibility"}
              </span>
            </button>
          </div>
        </div>

        {/* Security Tips */}
        <div className="change-password__tips">
          <h3>Gợi ý tạo mật khẩu mạnh:</h3>
          <ul>
            <li>Sử dụng ít nhất 10 ký tự</li>
            <li>Kết hợp chữ hoa, chữ thường, số và ký tự đặc biệt</li>
            <li>Không sử dụng thông tin cá nhân dễ đoán</li>
            <li>Không sử dụng mật khẩu đã dùng cho tài khoản khác</li>
          </ul>
        </div>

        <div className="change-password__actions">
          <button
            type="submit"
            className="change-password__submit-btn"
            disabled={loading}
          >
            {loading ? "Đang xử lý..." : "Đổi mật khẩu"}
          </button>
        </div>
      </form>
    </div>
    </>
  );
};

export default ChangePassword;
