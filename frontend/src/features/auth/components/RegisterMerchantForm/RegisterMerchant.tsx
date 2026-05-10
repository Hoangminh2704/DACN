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
  const [confirmPassword, setConfirmPassword] = useState("");
  const [shopName, setShopName] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    shopName?: string;
  }>({});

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

  // --- 3. VALIDATION HELPER ---
  const validateFields = () => {
    const errors: typeof fieldErrors = {};

    if (!fullName.trim()) {
      errors.fullName = "Full Name is required";
    }
    if (!email.trim()) {
      errors.email = "Email Address is required";
    }
    if (!password.trim()) {
      errors.password = "Password is required";
    }
    if (!confirmPassword.trim()) {
      errors.confirmPassword = "Confirm Password is required";
    }
    if (!shopName.trim()) {
      errors.shopName = "Shop Name is required";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // --- 4. XỬ LÝ ĐĂNG KÝ ---
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Validate required fields
    if (!validateFields()) {
      setError("Please fill in all required fields.");
      return;
    }

    setLoading(true);

    // Client-side validations
    const rules = getPasswordRules(password);
    const allPassed = Object.values(rules).every(Boolean);
    if (!allPassed) {
      setError("Password does not meet the security requirements.");
      setLoading(false);
      return;
    }
    if (password !== confirmPassword) {
      setError("Password and confirm password do not match.");
      setLoading(false);
      return;
    }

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
        },
      );

      if (res.status === 201) {
        // Đăng ký thành công -> Chuyển qua trang đăng nhập
        alert("🎉 Đăng ký thành công! Hãy đăng nhập để quản lý cửa hàng.");
        navigate("/auth/login");
      }
    } catch (err: any) {
      console.error("Register Error:", err);
      setError(
        err.response?.data?.error || "Đăng ký thất bại. Vui lòng thử lại.",
      );
    } finally {
      setLoading(false);
    }
  };

  // Password rules helper
  const getPasswordRules = (pwd: string) => {
    return {
      length: pwd.length >= 8,
      lower: /[a-z]/.test(pwd),
      upper: /[A-Z]/.test(pwd),
      number: /[0-9]/.test(pwd),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(pwd),
    };
  };

  const passwordRules = useMemo(() => getPasswordRules(password), [password]);

  const passwordStrength = useMemo(() => {
    const rules = Object.values(passwordRules).filter(Boolean).length;
    // Strength: 0-2 weak, 3-4 medium, 5 strong
    if (rules <= 2) return "weak";
    if (rules <= 4) return "medium";
    return "strong";
  }, [passwordRules]);

  // const formValid = useMemo(() => {
  //   const requiredFieldsFilled =
  //     fullName.trim() && email.trim() && shopName.trim();
  //   const rulesOk = Object.values(passwordRules).every(Boolean);
  //   const matches = password === confirmPassword;
  //   return Boolean(requiredFieldsFilled) && rulesOk && matches;
  // }, [fullName, email, shopName, passwordRules, password, confirmPassword]);

  return (
    <>
      <Helmet>
        <title>Đăng Ký Cửa Hàng | ShopSphere - Tạo shop trong 30 giây</title>
        <meta
          name="description"
          content="Đăng ký tài khoản ShopSphere để tạo cửa hàng trực tuyến miễn phí. Không cần viết code, khởi đầu bán hàng trong 30 giây."
        />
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
              <form
                className="register-form"
                onSubmit={handleRegister}
                noValidate
              >
                {/* Full Name */}
                <div className="form-group">
                  <label>Full Name</label>
                  <input
                    type="text"
                    placeholder="Enter your full name"
                    className={`form-input ${fieldErrors.fullName ? "is-invalid" : ""}`}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                  {fieldErrors.fullName && (
                    <small
                      style={{
                        color: "#dc2626",
                        display: "block",
                        marginTop: "0.25rem",
                        fontSize: "0.875rem",
                      }}
                    >
                      {fieldErrors.fullName}
                    </small>
                  )}
                </div>

                {/* Email Address */}
                <div className="form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    placeholder="Enter your email address"
                    className={`form-input ${fieldErrors.email ? "is-invalid" : ""}`}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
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

                {/* Password */}
                <div className="form-group">
                  <label>Password</label>
                  <input
                    type="password"
                    placeholder="Create a password"
                    className={`form-input ${fieldErrors.password ? "is-invalid" : ""}`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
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
                  {/* Password strength meter */}
                  <div
                    className={`password-strength ${password ? passwordStrength : ""}`}
                  >
                    <div className="strength-bar" aria-hidden="true">
                      <div
                        className={`strength-fill ${password ? passwordStrength : ""}`}
                      />
                    </div>
                    <div className="strength-label">
                      {password ? passwordStrength : ""}
                    </div>
                  </div>

                  {/* Password requirements label */}
                  <small className="form-text text-muted d-block mt-2">
                    <span
                      className="material-symbols-outlined"
                      style={{
                        fontSize: "16px",
                        verticalAlign: "middle",
                        marginRight: "4px",
                      }}
                    >
                      info
                    </span>
                    Password requirements:
                  </small>

                  {/* Password rules */}
                  <ul className="mt-2 mb-0 ps-3 password-rules">
                    <li
                      className={passwordRules.length ? "ok mb-1" : "fail mb-1"}
                    >
                      At least 8 characters
                    </li>
                    <li
                      className={passwordRules.upper ? "ok mb-1" : "fail mb-1"}
                    >
                      One uppercase letter (A-Z)
                    </li>
                    <li
                      className={passwordRules.lower ? "ok mb-1" : "fail mb-1"}
                    >
                      One lowercase letter (a-z)
                    </li>
                    <li
                      className={passwordRules.number ? "ok mb-1" : "fail mb-1"}
                    >
                      One number (0-9)
                    </li>
                    <li
                      className={
                        passwordRules.special ? "ok mb-1" : "fail mb-1"
                      }
                    >
                      One special character
                    </li>
                  </ul>
                </div>

                {/* Confirm Password */}
                <div className="form-group">
                  <label>Confirm Password</label>
                  <input
                    type="password"
                    placeholder="Re-enter your password"
                    className={`form-input ${fieldErrors.confirmPassword ? "is-invalid" : ""}`}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  {fieldErrors.confirmPassword && (
                    <small
                      style={{
                        color: "#dc2626",
                        display: "block",
                        marginTop: "0.25rem",
                        fontSize: "0.875rem",
                      }}
                    >
                      {fieldErrors.confirmPassword}
                    </small>
                  )}
                </div>

                {/* Shop Name */}
                <div className="form-group">
                  <label>Shop Name</label>
                  <input
                    type="text"
                    placeholder="e.g. My Awesome Shop"
                    className={`form-input ${fieldErrors.shopName ? "is-invalid" : ""}`}
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                  />
                  {fieldErrors.shopName && (
                    <small
                      style={{
                        color: "#dc2626",
                        display: "block",
                        marginTop: "0.25rem",
                        fontSize: "0.875rem",
                      }}
                    >
                      {fieldErrors.shopName}
                    </small>
                  )}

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
