import React, { useState, useEffect, useMemo } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import "./RegisterMerchant.scss";

const RegisterMerchant: React.FC = () => {
  const navigate = useNavigate();

  // --- 1. KHAI BÁO STATE ---
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shopName, setShopName] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // --- 2. LOGIC TẠO SLUG TỰ ĐỘNG ---
  // Tự động biến "Shop Thời Trang" thành "shop-thoi-trang" để hiện preview
  const shopSlug = useMemo(() => {
    return shopName
      .toLowerCase()
      .trim()
      .replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, "a")
      .replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, "e")
      .replace(/ì|í|ị|ỉ|ĩ/g, "i")
      .replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, "o")
      .replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, "u")
      .replace(/ỳ|ý|ỵ|ỷ|ỹ/g, "y")
      .replace(/đ/g, "d")
      .replace(/\s+/g, "-") // Đổi khoảng trắng thành dấu gạch ngang
      .replace(/[^\w-]+/g, ""); // Bỏ ký tự đặc biệt
  }, [shopName]);

  // Set class cho body khi component mount (Giữ nguyên logic UI của bạn)
  useEffect(() => {
    document.body.classList.add("no-header-padding");
    return () => {
      document.body.classList.remove("no-header-padding");
    };
  }, []);

  // --- 3. XỬ LÝ ĐĂNG KÝ ---
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Gọi API Backend tạo Merchant
      // Lưu ý: Đảm bảo bạn đã có API này ở Backend (Giai đoạn 1)
      const res = await axios.post(
        "http://localhost:4000/api/auth/register-merchant",
        {
          username: fullName,
          email,
          password,
          shopName, // Backend sẽ dùng cái này để tạo slug thật
        }
      );

      if (res.status === 201) {
        // Đăng ký thành công -> Chuyển qua trang đăng nhập
        alert("🎉 Đăng ký thành công! Hãy đăng nhập để quản lý cửa hàng.");
        navigate("/auth/login");
      }
    } catch (err: any) {
      console.error("Register Error:", err);
      setError(
        err.response?.data?.error || "Đăng ký thất bại. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Đăng Ký Cửa Hàng | ShopSphere - Tạo shop trong 30 giây</title>
        <meta name="description" content="Đăng ký tài khoản ShopSphere để tạo cửa hàng trực tuyến miễn phí. Không cần viết code, khởi đầu bán hàng trong 30 giây." />
      </Helmet>
      <div className="register-page">
        <div className="register-container">
          <div className="content-wrapper">
          {/* Header Section */}
          <div className="header">
            <h1 className="title">Launch your store in 30 seconds</h1>
            <p className="subtitle">
              Create an account to start selling online.
            </p>
          </div>

          {/* Error Message (Thêm vào để hiện lỗi nếu có) */}
          {error && (
            <div
              className="error-message"
              style={{
                color: "#ef4444",
                backgroundColor: "#fee2e2",
                padding: "10px",
                borderRadius: "6px",
                marginBottom: "15px",
                textAlign: "center",
                fontSize: "0.9rem",
              }}
            >
              {error}
            </div>
          )}

          {/* Card Section */}
          <div className="card">
            <form className="register-form" onSubmit={handleRegister}>
              {/* Full Name */}
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  className="form-input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              {/* Email Address */}
              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  placeholder="Enter your email address"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              {/* Password */}
              <div className="form-group">
                <label>Password</label>
                <div className="password-wrapper">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a password"
                    className="form-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="toggle-password"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    <span className="material-symbols-outlined">
                      {showPassword ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Shop Name */}
              <div className="form-group">
                <label>Shop Name</label>
                <input
                  type="text"
                  placeholder="e.g. My Awesome Shop"
                  className="form-input"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  required
                />

                {/* Dynamic URL Preview */}
                <p className="shop-url-preview">
                  Your shop URL: your-domain.com/shop/
                  <span
                    className="url-suffix"
                    style={{ fontWeight: "bold", color: "#4A90E2" }}
                  >
                    {shopSlug || "your-shop-name"}
                  </span>
                </p>
              </div>

              {/* Submit Button */}
              <button type="submit" className="btn-submit" disabled={loading}>
                {loading ? "Creating Store..." : "Create My Store"}
              </button>
            </form>
          </div>

          {/* Footer */}
          <div className="footer">
            <p>
              Already have an account? <Link to="/auth/login">Log In</Link>
            </p>
          </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default RegisterMerchant;
