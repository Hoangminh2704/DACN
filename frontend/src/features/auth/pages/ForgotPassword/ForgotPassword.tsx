import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate } from "react-router-dom";
import { AuthService } from "@shared/services/authService";
import "./ForgotPassword.scss";

const ForgotPassword: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    document.body.classList.add("no-header-padding");
    return () => {
      document.body.classList.remove("no-header-padding");
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Vui lòng nhập email");
      return;
    }

    setLoading(true);
    const result = await AuthService.requestPasswordReset(email.trim());
    if (result.success) {
      setSuccess(
        result.message || "Nếu email tồn tại, chúng tôi đã gửi hướng dẫn.",
      );
      setEmail("");
    } else {
      setError(
        result.error ||
          result.message ||
          "Không thể gửi email đặt lại mật khẩu.",
      );
    }
    setLoading(false);
  };

  return (
    <>
      <Helmet>
        <title>Quên Mật Khẩu | ShopSphere</title>
        <meta
          name="description"
          content="Gửi email đặt lại mật khẩu cho tài khoản ShopSphere."
        />
      </Helmet>
      <div className="forgot-password-page">
        <div className="forgot-password-card">
          <div className="forgot-password-badge">ShopSphere</div>
          <h1>Quên mật khẩu</h1>
          <p>
            Nhập email đã đăng ký, chúng tôi sẽ gửi link đặt lại mật khẩu có
            hiệu lực trong 30 phút.
          </p>

          <form onSubmit={handleSubmit} className="forgot-password-form">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />

            {error && <div className="forgot-password-error">{error}</div>}
            {success && (
              <div className="forgot-password-success">{success}</div>
            )}

            <button type="submit" disabled={loading}>
              {loading ? "Đang gửi..." : "Gửi email đặt lại mật khẩu"}
            </button>
          </form>

          <div className="forgot-password-links">
            <Link to="/auth/login">Quay lại đăng nhập</Link>
            <button type="button" onClick={() => navigate("/")}>
              Về trang chủ
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default ForgotPassword;
