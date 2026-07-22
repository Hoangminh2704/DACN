import React, { useState } from "react";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";
import "./Auth.scss";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Auth: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const navigate = useNavigate();

  // Login fields
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  // Sign up fields (KYC)
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [address, setAddress] = useState("");
  const [signUpError, setSignUpError] = useState("");
  const [signUpSuccess, setSignUpSuccess] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");

  const switchToLogin = () => {
    setIsLogin(true);
    setLoginError("");
    setSignUpError("");
  };

  const switchToSignUp = () => {
    setIsLogin(false);
    setLoginError("");
    setSignUpError("");
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    if (!emailRegex.test(loginEmail)) {
      setLoginError("Email không hợp lệ");
      return;
    }
    if (!loginPassword) {
      setLoginError("Vui lòng nhập mật khẩu");
      return;
    }

    // Call backend login
    fetch(`http://localhost:4000/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: loginEmail, password: loginPassword }),
    })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data?.error || "Login failed");

        // Store auth token and user
        if (data.token) {
          localStorage.setItem("auth_token", data.token);
        }
        localStorage.setItem("user", JSON.stringify(data.user));

        // Check if there's a redirect path saved
        const redirectPath = localStorage.getItem("redirect_after_login");
        if (redirectPath) {
          localStorage.removeItem("redirect_after_login");
          navigate(redirectPath);
        } else {
          // Get current shop slug from URL
          const pathParts = window.location.pathname.split("/");
          const shopIndex = pathParts.indexOf("shop");
          const shopSlug =
            shopIndex >= 0 && pathParts[shopIndex + 1]
              ? pathParts[shopIndex + 1]
              : null;

          if (shopSlug) {
            navigate(`/shop/${shopSlug}/home`);
          } else {
            navigate("/");
          }
        }
      })
      .catch((err) => {
        setLoginError(String(err.message || err));
      });
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setSignUpError("");
    setSignUpSuccess(false);

    if (!username.trim()) {
      setSignUpError("Vui lòng nhập tên đăng nhập");
      return;
    }
    if (!emailRegex.test(email)) {
      setSignUpError("Email không hợp lệ");
      return;
    }
    if (password.length < 6) {
      setSignUpError("Mật khẩu tối thiểu 6 ký tự");
      return;
    }
    if (!/^[0-9]{7,15}$/.test(phoneNumber)) {
      setSignUpError("SĐT phải là chữ số, 7-15 ký tự");
      return;
    }
    if (!address.trim()) {
      setSignUpError("Vui lòng nhập địa chỉ");
      return;
    }

    // Call backend register (include username)
    fetch(`/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password, phoneNumber, address }),
    })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data?.error || "Registration failed");
        localStorage.setItem("user", JSON.stringify(data.user));
        // Success: show message and switch to login tab with pre-filled email
        setSignUpSuccess(true);
        setRegisteredEmail(email);
        setLoginEmail(email);
        setUsername("");
        setEmail("");
        setPassword("");
        setPhoneNumber("");
        setAddress("");
        // Auto-switch to login tab after 1.5 seconds
        setTimeout(() => {
          setIsLogin(true);
          setSignUpSuccess(false);
        }, 1500);
      })
      .catch((err) => setSignUpError(String(err.message || err)));
  };

  const handleMigrate = async () => {
    try {
      const usersRaw = localStorage.getItem("users") || "[]";
      const users = JSON.parse(usersRaw);
      if (!Array.isArray(users) || users.length === 0) {
        alert("Không có dữ liệu người dùng cục bộ để đồng bộ");
        return;
      }

      const res = await fetch(`/api/auth/migrate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ users }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Migration failed");
      alert(
        `Đã đồng bộ: ${data.migrated} người dùng. Xem console để biết chi tiết.`,
      );
      console.log("Migration result:", data);
    } catch (err) {
      alert(String((err as any).message || err));
    }
  };

  return (
    <>
      <Helmet>
        <title>{isLogin ? "Đăng Nhập" : "Đăng Ký"} | ShopSphere</title>
        <meta
          name="description"
          content="Đăng nhập hoặc đăng ký tài khoản ShopSphere để mua sắm và quản lý đơn hàng."
        />
      </Helmet>
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-tabs">
            <button className={isLogin ? "active" : ""} onClick={switchToLogin}>
              Đăng nhập
            </button>
            <button
              className={!isLogin ? "active" : ""}
              onClick={switchToSignUp}
            >
              Đăng ký
            </button>
          </div>

          <div
            style={{
              marginBottom: 10,
              display: "flex",
              justifyContent: "flex-end",
            }}
          >
            <button
              onClick={handleMigrate}
              style={{
                background: "transparent",
                border: "none",
                color: "#026987",
                cursor: "pointer",
              }}
            >
              Đồng bộ người dùng cục bộ
            </button>
          </div>

          {isLogin ? (
            <form className="auth-form" onSubmit={handleLogin}>
              <label>Email</label>
              <input
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
              <label>Mật khẩu</label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
              {loginError && <div className="auth-error">{loginError}</div>}
              <div className="auth-actions">
                <button
                  type="button"
                  className="back-home"
                  onClick={() => navigate("/")}
                >
                  Trở về trang chủ
                </button>
                <button type="submit" className="auth-submit">
                  Đăng nhập
                </button>
              </div>
              <div style={{ marginTop: 12, textAlign: "right" }}>
                <button
                  type="button"
                  onClick={() => navigate("/auth/forgot-password")}
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "#026987",
                    cursor: "pointer",
                    fontSize: 14,
                    padding: 0,
                  }}
                >
                  Quên mật khẩu?
                </button>
              </div>
            </form>
          ) : (
            <form className="auth-form" onSubmit={handleSignUp}>
              {signUpSuccess && (
                <div
                  style={{
                    background: "#d4edda",
                    border: "1px solid #c3e6cb",
                    color: "#155724",
                    padding: "12px",
                    borderRadius: "6px",
                    marginBottom: "16px",
                    fontSize: "14px",
                  }}
                >
                  ✓ Đăng ký tài khoản thành công! Vui lòng đăng nhập...
                </div>
              )}
              <label>Tên người dùng</label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
              <label>Email</label>
              <input value={email} onChange={(e) => setEmail(e.target.value)} />
              <label>Mật khẩu</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <label>Số điện thoại</label>
              <input
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
              />
              <label>Địa chỉ</label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
              {signUpError && <div className="auth-error">{signUpError}</div>}
              <div className="auth-actions">
                <button
                  type="button"
                  className="back-home"
                  onClick={() => navigate("/")}
                >
                  Trở về trang chủ
                </button>
                <button type="submit" className="auth-submit">
                  Đăng ký
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </>
  );
};

export default Auth;
