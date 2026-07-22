import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import "./Login.scss";

const Login: React.FC = () => {
  const navigate = useNavigate();

  // --- 1. KHAI BÁO STATE ---
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  // Set class cho body khi component mount (Giữ nguyên logic của bạn)
  useEffect(() => {
    document.body.classList.add("no-header-padding");
    return () => {
      document.body.classList.remove("no-header-padding");
    };
  }, []);

  // --- 2. VALIDATION HELPER ---
  const validateFields = () => {
    const errors: typeof fieldErrors = {};

    if (!email.trim()) {
      errors.email = "Email is required";
    }
    if (!password.trim()) {
      errors.password = "Password is required";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // --- 3. XỬ LÝ ĐĂNG NHẬP ---
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Validate required fields
    if (!validateFields()) {
      setError("Please fill in all required fields.");
      return;
    }

    setLoading(true);

    try {
      // Gọi API Backend
      const res = await axios.post("http://localhost:4000/api/auth/login", {
        email,
        password,
      });

      const { user, shop, token } = res.data;

      // ===== XÓA TẤT CẢ CACHE CŨ TRƯỚC KHI LƯU MỚI =====
      localStorage.removeItem("admin_shop_slug");
      localStorage.removeItem("current_store_id");
      localStorage.removeItem("user_info"); // Old key
      localStorage.removeItem("user_role"); // Old key
      // ==========================================

      // A. Lưu thông tin user với KEYS MỚI (auth_token, user)
      if (token) {
        localStorage.setItem("auth_token", token);
      }
      localStorage.setItem("user", JSON.stringify(user));

      // A.1. Sync cart from localStorage to database (for CUSTOMER role only)
      if (user.role === "CUSTOMER") {
        try {
          const { syncLocalStorageCart } =
            await import("../../../../services/cartApi");
          await syncLocalStorageCart();
          console.log("✅ Cart synced successfully after login");
        } catch (syncError) {
          console.error("⚠️ Failed to sync cart:", syncError);
          // Don't block login if sync fails
        }
      }

      // B. Logic chuyển hướng
      if (user.role === "MERCHANT") {
        if (shop) {
          // Trường hợp 1: Là chủ shop và ĐÃ CÓ shop
          console.log("👑 Merchant Login -> Dashboard");
          console.log("🏪 Shop Info:", shop); // Debug shop info

          // Lưu slug và storeId của shop vào localStorage
          localStorage.setItem("admin_shop_slug", shop.slug);
          localStorage.setItem("storeId", shop.id); // ✅ Lưu storeId

          navigate("/admin"); // Chuyển vào trang quản trị
        } else {
          // Trường hợp 2: Là chủ shop nhưng CHƯA tạo shop (Mới đăng ký xong)
          console.log("⚠️ Merchant Login -> Onboarding");
          navigate("/auth/register-merchant"); // Chuyển sang trang tạo shop
        }
      } else {
        // Trường hợp 3: Là khách hàng mua sắm
        console.log("🛒 Customer Login -> Home");

        // Check if user was redirected here from another page
        const redirectPath = localStorage.getItem("redirect_after_login");

        if (redirectPath) {
          // Clear the redirect path and navigate back
          localStorage.removeItem("redirect_after_login");
          console.log("↩️ Redirecting back to:", redirectPath);
          navigate(redirectPath);
          return;
        }

        // Debug: Kiểm tra tất cả localStorage keys
        console.log("📦 All localStorage keys:", Object.keys(localStorage));
        console.log(
          "📦 last_visited_shop_slug:",
          localStorage.getItem("last_visited_shop_slug"),
        );
        console.log(
          "📦 last_visited_shop_name:",
          localStorage.getItem("last_visited_shop_name"),
        );

        // Kiểm tra xem có đang ở trong shop không
        const lastVisitedShopSlug = localStorage.getItem(
          "last_visited_shop_slug",
        );

        if (lastVisitedShopSlug) {
          // Nếu đã từng vào shop nào đó -> Quay lại shop đó
          console.log("🏪 Redirect to shop:", lastVisitedShopSlug);
          navigate(`/shop/${lastVisitedShopSlug}/home`);
        } else {
          // Nếu không có shop nào -> Về landing page
          console.log("🏠 Redirect to landing page");
          navigate("/");
        }
      }
    } catch (err: any) {
      console.error("Login Failed:", err);
      // Hiển thị lỗi từ Backend hoặc lỗi mặc định
      setError(
        err.response?.data?.error || "Email hoặc mật khẩu không chính xác.",
      );
    } finally {
      setLoading(false); // Tắt loading dù thành công hay thất bại
    }
  };

  return (
    <>
      <Helmet>
        <title>Đăng Nhập | ShopSphere - Quản lý cửa hàng của bạn</title>
        <meta
          name="description"
          content="Đăng nhập vào ShopSphere để quản lý cửa hàng trực tuyến, theo dõi đơn hàng và tương tác với khách hàng."
        />
      </Helmet>
      <div className="login-page">
        <div className="login-layout">
          {/* Left Side: Hero Image Section */}
          <div className="hero-panel">
            <div className="hero-background" />
            <div className="hero-content">
              <h1 className="hero-title">
                Khởi đầu hành trình kinh doanh của bạn
              </h1>
            </div>
          </div>

          {/* Right Side: Form Section */}
          <div className="form-panel">
            <div className="form-container">
              {/* Header */}
              <div className="form-header">
                <div className="brand">
                  <span className="material-symbols-outlined brand-icon">
                    shopping_bag
                  </span>
                  <span className="brand-name">ShopSphere</span>
                </div>
                <h2 className="title">Đăng nhập</h2>
                <p className="subtitle">
                  Chào mừng trở lại! Vui lòng nhập thông tin của bạn.
                </p>
              </div>

              {/* Error Alert (Chỉ hiện khi có lỗi) */}
              {error && (
                <div className="alert-error">
                  <span className="material-symbols-outlined icon">error</span>
                  <span className="text">{error}</span>
                </div>
              )}

              {/* Form */}
              <form className="login-form" onSubmit={handleLogin} noValidate>
                {/* Email Input */}
                <div className="form-group">
                  <label>Email</label>
                  <div
                    className={`input-wrapper ${fieldErrors.email ? "has-error" : ""}`}
                  >
                    <div className="input-icon">
                      <span className="material-symbols-outlined">mail</span>
                    </div>
                    <input
                      type="email"
                      placeholder="Nhập email của bạn"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  {fieldErrors.email && (
                    <small
                      style={{
                        color: "#dc2626",
                        display: "block",
                        marginTop: "0.25rem",
                        fontSize: "0.875rem",
                      }}
                    >
                      {fieldErrors.email}
                    </small>
                  )}
                </div>

                {/* Password Input */}
                <div className="form-group">
                  <label>Mật khẩu</label>
                  <div
                    className={`input-wrapper ${fieldErrors.password ? "has-error" : ""}`}
                  >
                    <div className="input-icon">
                      <span className="material-symbols-outlined">lock</span>
                    </div>
                    <input
                      type="password"
                      placeholder="Nhập mật khẩu"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                  {fieldErrors.password && (
                    <small
                      style={{
                        color: "#dc2626",
                        display: "block",
                        marginTop: "0.25rem",
                        fontSize: "0.875rem",
                      }}
                    >
                      {fieldErrors.password}
                    </small>
                  )}
                </div>

                {/* Remember Me & Forgot Password */}
                <div className="form-actions">
                  <label className="remember-me">
                    <input type="checkbox" />
                    <span>Ghi nhớ đăng nhập</span>
                  </label>
                  <Link to="/auth/forgot-password" className="forgot-password">
                    Quên mật khẩu?
                  </Link>
                </div>

                {/* Submit Button */}
                <button type="submit" className="btn-submit" disabled={loading}>
                  {loading ? "Đang xử lý..." : "Đăng Nhập"}
                </button>
              </form>

              {/* Footer */}
              <div className="form-footer">
                <p>
                  Chưa có tài khoản?{" "}
                  <Link to="/auth/register-merchant">Tạo cửa hàng ngay</Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Login;
