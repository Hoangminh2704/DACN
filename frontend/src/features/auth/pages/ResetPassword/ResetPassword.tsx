import React, { useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AuthService } from "@shared/services/authService";
import "./ResetPassword.scss";

const ResetPassword: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const passwordStrength = useMemo(() => {
    if (newPassword.length < 6) return "weak";
    if (newPassword.length < 10) return "medium";
    if (
      /[A-Z]/.test(newPassword) &&
      /[a-z]/.test(newPassword) &&
      /[0-9]/.test(newPassword)
    ) {
      return "strong";
    }
    return "medium";
  }, [newPassword]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!token) {
      setError(
        "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã bị thiếu token.",
      );
      return;
    }

    if (!newPassword || !confirmPassword) {
      setError("Vui lòng nhập đầy đủ mật khẩu mới");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp");
      return;
    }

    setLoading(true);
    const result = await AuthService.resetPassword(
      token,
      newPassword,
      confirmPassword,
    );
    if (result.success) {
      setSuccess(result.message || "Đặt lại mật khẩu thành công.");
      setTimeout(() => navigate("/auth/login"), 1200);
    } else {
      setError(result.error || result.message || "Đặt lại mật khẩu thất bại.");
    }
    setLoading(false);
  };

  return (
    <>
      <Helmet>
        <title>Đặt Lại Mật Khẩu | ShopSphere</title>
        <meta
          name="description"
          content="Đặt lại mật khẩu tài khoản ShopSphere bằng liên kết trong email."
        />
      </Helmet>
      <div className="reset-password-page">
        <div className="reset-password-card">
          <div className="reset-password-badge">ShopSphere</div>
          <h1>Đặt lại mật khẩu</h1>
          <p>
            Nhập mật khẩu mới cho tài khoản của bạn. Liên kết này chỉ có hiệu
            lực trong 30 phút.
          </p>

          {!token && (
            <div className="reset-password-error">
              Thiếu token đặt lại mật khẩu. Vui lòng yêu cầu lại email.
            </div>
          )}

          <form onSubmit={handleSubmit} className="reset-password-form">
            <label htmlFor="newPassword">Mật khẩu mới</label>
            <input
              id="newPassword"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nhập mật khẩu mới"
              minLength={6}
            />

            <div
              className={`reset-password-strength reset-password-strength--${passwordStrength}`}
            >
              <span>Độ mạnh:</span>
              <strong>
                {passwordStrength === "weak" && "Yếu"}
                {passwordStrength === "medium" && "Trung bình"}
                {passwordStrength === "strong" && "Mạnh"}
              </strong>
            </div>

            <label htmlFor="confirmPassword">Xác nhận mật khẩu mới</label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              minLength={6}
            />

            {error && <div className="reset-password-error">{error}</div>}
            {success && <div className="reset-password-success">{success}</div>}

            <button type="submit" disabled={loading || !token}>
              {loading ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
            </button>
          </form>

          <div className="reset-password-links">
            <Link to="/auth/forgot-password">Gửi lại email</Link>
            <button type="button" onClick={() => navigate("/auth/login")}>
              Quay lại đăng nhập
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default ResetPassword;
