import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate } from "react-router-dom";
import "./LandingPage.scss";

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState("");

  const handleStartTrial = () => {
    navigate("/auth/register-merchant");
  };

  const handleGoDashboard = () => {
    navigate("/admin");
  };

  // Check login status when entering the page
  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    const userString = localStorage.getItem("user");
    const adminShopSlug = localStorage.getItem("admin_shop_slug");

    console.log("🔍 [Landing Page] Auth Check:", {
      hasToken: !!token,
      userString: userString,
      adminShopSlug: adminShopSlug,
    });

    // Parse user data if exists
    if (token && userString) {
      try {
        const user = JSON.parse(userString);
        console.log("👤 [Landing Page] User data:", user);

        // If there's a token and the user is a Merchant
        if (user.role === "MERCHANT") {
          setIsLoggedIn(true);
          setUserName(user.email || user.username || "User");
          console.log(
            "✅ [Landing Page] User is logged in as MERCHANT:",
            user.email
          );
          console.log("🏪 [Landing Page] Admin shop slug:", adminShopSlug);
        } else {
          console.log("ℹ️ [Landing Page] User is logged in as CUSTOMER");
        }
      } catch (error) {
        console.error("❌ [Landing Page] Failed to parse user data:", error);
      }
    } else {
      console.log(
        "❌ [Landing Page] User is NOT logged in (no token or user data)"
      );
    }
  }, []);

  // Remove header padding when on landing page
  useEffect(() => {
    document.body.classList.add("no-header-padding");
    return () => {
      document.body.classList.remove("no-header-padding");
    };
  }, []);

  return (
    <>
      <Helmet>
        <title>Tạo Website Bán Hàng Trong 30 Giây | ShopSphere</title>
        <meta name="description" content="ShopSphere - Nền tảng tạo website bán hàng trực tuyến nhanh chóng, dễ dàng. Hỗ trợ đa cửa hàng, quản lý sản phẩm, đơn hàng và chatbot AI thông minh." />
        <meta property="og:title" content="ShopSphere - Tạo Website Bán Hàng Trong 30 Giây" />
        <meta property="og:description" content="Nền tảng tạo website bán hàng trực tuyến nhanh chóng với chatbot AI thông minh. Không cần viết code." />
        <meta property="og:type" content="website" />
        <link rel="canonical" href="https://shopsphere.vn/" />
      </Helmet>
      <div className="landing-page">
      {/* Header / Navbar */}
      <header className="landing-page__header">
        <div className="landing-page__container">
          <div className="landing-page__navbar">
            {/* Logo */}
            <Link to="/" className="landing-page__logo">
              <span className="material-symbols-outlined landing-page__logo-icon">
                storefront
              </span>
              <span className="landing-page__logo-text">ShopSphere</span>
            </Link>

            {/* Navigation Links */}
            <nav className="landing-page__nav">
              <a href="#features" className="landing-page__nav-link">
                Features
              </a>
              <a href="#pricing" className="landing-page__nav-link">
                Pricing
              </a>
              <a href="#resources" className="landing-page__nav-link">
                Resources
              </a>
            </nav>

            {/* Auth Actions */}
            <div className="landing-page__auth">
              {isLoggedIn ? (
                // CASE 1: ĐÃ ĐĂNG NHẬP -> Hiện nút vào Dashboard
                <>
                  <span className="landing-page__welcome-text">
                    👋 Chào {userName.split("@")[0]}!
                  </span>
                  <button
                    onClick={handleGoDashboard}
                    className="landing-page__btn landing-page__btn--primary"
                  >
                    <span className="material-symbols-outlined">dashboard</span>
                    Truy cập Dashboard
                  </button>
                </>
              ) : (
                // CASE 2: CHƯA ĐĂNG NHẬP -> Hiện nút Login/Register
                <>
                  <Link
                    to="/auth/login"
                    className="landing-page__btn landing-page__btn--secondary"
                  >
                    Log In
                  </Link>
                  <Link
                    to="/auth/register-merchant"
                    className="landing-page__btn landing-page__btn--primary"
                  >
                    Start Free Trial
                  </Link>
                </>
              )}
            </div>

            {/* Mobile Menu Toggle */}
            <button className="landing-page__mobile-toggle">
              <span className="material-symbols-outlined">menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* Welcome Back Banner (Only show if logged in) */}
      {isLoggedIn && (
        <div className="landing-page__welcome-banner">
          <div className="landing-page__container">
            <p>
              <span className="material-symbols-outlined">verified</span>
              🎉 Chào mừng trở lại! Cửa hàng của bạn đang hoạt động tốt.
              <span onClick={handleGoDashboard}>Quản lý ngay →</span>
            </p>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="landing-page__hero">
        <div className="landing-page__container">
          <div className="landing-page__hero-content">
            {/* Left Side - Content */}
            <div className="landing-page__hero-text">
              <h1 className="landing-page__hero-headline">
                Launch Your Dream Store in{" "}
                <span className="landing-page__hero-highlight">30 Seconds</span>
              </h1>
              <p className="landing-page__hero-subheadline">
                The all-in-one platform to build, manage, and scale your online
                business without writing a single line of code.
              </p>

              <div className="landing-page__hero-cta">
                <button
                  className="landing-page__btn landing-page__btn--cta"
                  onClick={handleStartTrial}
                >
                  <span className="material-symbols-outlined">
                    rocket_launch
                  </span>
                  Create Your Store Now
                </button>
                <p className="landing-page__hero-note">
                  No credit card required • Free 14-day trial
                </p>
              </div>

              {/* Trust Indicators */}
              <div className="landing-page__hero-stats">
                <div className="landing-page__stat">
                  <span className="landing-page__stat-number">10K+</span>
                  <span className="landing-page__stat-label">
                    Active Stores
                  </span>
                </div>
                <div className="landing-page__stat">
                  <span className="landing-page__stat-number">99.9%</span>
                  <span className="landing-page__stat-label">Uptime</span>
                </div>
                <div className="landing-page__stat">
                  <span className="landing-page__stat-number">24/7</span>
                  <span className="landing-page__stat-label">Support</span>
                </div>
              </div>
            </div>

            {/* Right Side - Visual */}
            <div className="landing-page__hero-visual">
              <div className="landing-page__hero-image">
                <div className="landing-page__dashboard-mockup">
                  <div className="landing-page__mockup-header">
                    <span className="landing-page__mockup-dot"></span>
                    <span className="landing-page__mockup-dot"></span>
                    <span className="landing-page__mockup-dot"></span>
                  </div>
                  <div className="landing-page__mockup-content">
                    <span className="material-symbols-outlined landing-page__mockup-icon">
                      dashboard
                    </span>
                    <p className="landing-page__mockup-text">
                      Your Store Dashboard
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="landing-page__features" id="features">
        <div className="landing-page__container">
          <div className="landing-page__section-header">
            <h2 className="landing-page__section-title">
              Everything you need to sell online
            </h2>
            <p className="landing-page__section-subtitle">
              Powerful features to help you build and grow your business
            </p>
          </div>

          <div className="landing-page__features-grid">
            {/* Feature 1 */}
            <div className="landing-page__feature-card">
              <div className="landing-page__feature-icon">
                <span className="material-symbols-outlined">store</span>
              </div>
              <h3 className="landing-page__feature-title">
                Beautiful Storefront
              </h3>
              <p className="landing-page__feature-description">
                Choose from stunning, mobile-responsive themes that convert
                visitors into customers. No coding required.
              </p>
              <ul className="landing-page__feature-list">
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Mobile-first design
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Customizable themes
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Fast loading speed
                </li>
              </ul>
            </div>

            {/* Feature 2 */}
            <div className="landing-page__feature-card landing-page__feature-card--highlight">
              <div className="landing-page__feature-badge">Most Popular</div>
              <div className="landing-page__feature-icon">
                <span className="material-symbols-outlined">dashboard</span>
              </div>
              <h3 className="landing-page__feature-title">
                Powerful Admin Dashboard
              </h3>
              <p className="landing-page__feature-description">
                Manage your products, orders, and customers from one intuitive
                dashboard. Track sales and analytics in real-time.
              </p>
              <ul className="landing-page__feature-list">
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Product management
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Order tracking
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Real-time analytics
                </li>
              </ul>
            </div>

            {/* Feature 3 */}
            <div className="landing-page__feature-card">
              <div className="landing-page__feature-icon">
                <span className="material-symbols-outlined">smart_toy</span>
              </div>
              <h3 className="landing-page__feature-title">
                AI-Powered Assistant
              </h3>
              <p className="landing-page__feature-description">
                Smart chatbot that helps your customers 24/7. Answer questions,
                recommend products, and boost sales automatically.
              </p>
              <ul className="landing-page__feature-list">
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  24/7 customer support
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Product recommendations
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Smart search
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="landing-page__pricing" id="pricing">
        <div className="landing-page__container">
          <div className="landing-page__section-header">
            <h2 className="landing-page__section-title">
              Simple, transparent pricing
            </h2>
            <p className="landing-page__section-subtitle">
              Choose the plan that's right for your business. All plans include
              a 14-day free trial.
            </p>
          </div>

          <div className="landing-page__pricing-grid">
            {/* Starter Plan */}
            <div className="landing-page__pricing-card">
              <div className="landing-page__pricing-header">
                <h3 className="landing-page__pricing-name">Starter</h3>
                <p className="landing-page__pricing-description">
                  Perfect for getting started
                </p>
              </div>
              <div className="landing-page__pricing-price">
                <span className="landing-page__pricing-currency">$</span>
                <span className="landing-page__pricing-amount">0</span>
                <span className="landing-page__pricing-period">/month</span>
              </div>
              <ul className="landing-page__pricing-features">
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Up to 10 products
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Basic storefront themes
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Mobile responsive
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Email support
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Basic analytics
                </li>
              </ul>
              <button
                className="landing-page__pricing-btn landing-page__pricing-btn--secondary"
                onClick={handleStartTrial}
              >
                Start Free Trial
              </button>
            </div>

            {/* Professional Plan */}
            <div className="landing-page__pricing-card landing-page__pricing-card--popular">
              <div className="landing-page__pricing-badge">Most Popular</div>
              <div className="landing-page__pricing-header">
                <h3 className="landing-page__pricing-name">Professional</h3>
                <p className="landing-page__pricing-description">
                  Best for growing businesses
                </p>
              </div>
              <div className="landing-page__pricing-price">
                <span className="landing-page__pricing-currency">$</span>
                <span className="landing-page__pricing-amount">29</span>
                <span className="landing-page__pricing-period">/month</span>
              </div>
              <ul className="landing-page__pricing-features">
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Unlimited products
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Premium themes
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  AI-powered chatbot
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Priority support
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Advanced analytics
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Custom domain
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Remove ShopSphere branding
                </li>
              </ul>
              <button
                className="landing-page__pricing-btn landing-page__pricing-btn--primary"
                onClick={handleStartTrial}
              >
                Start Free Trial
              </button>
            </div>

            {/* Enterprise Plan */}
            <div className="landing-page__pricing-card">
              <div className="landing-page__pricing-header">
                <h3 className="landing-page__pricing-name">Enterprise</h3>
                <p className="landing-page__pricing-description">
                  For large-scale operations
                </p>
              </div>
              <div className="landing-page__pricing-price">
                <span className="landing-page__pricing-currency">$</span>
                <span className="landing-page__pricing-amount">99</span>
                <span className="landing-page__pricing-period">/month</span>
              </div>
              <ul className="landing-page__pricing-features">
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Everything in Professional
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Multi-store management
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Dedicated account manager
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  24/7 phone support
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  Custom integrations
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  API access
                </li>
                <li>
                  <span className="material-symbols-outlined">
                    check_circle
                  </span>
                  White-label solution
                </li>
              </ul>
              <button
                className="landing-page__pricing-btn landing-page__pricing-btn--secondary"
                onClick={handleStartTrial}
              >
                Contact Sales
              </button>
            </div>
          </div>

          {/* Pricing Note */}
          <div className="landing-page__pricing-note">
            <p>
              <span className="material-symbols-outlined">info</span>
              All plans include SSL certificate, 99.9% uptime guarantee, and no
              transaction fees.
            </p>
          </div>
        </div>
      </section>

      {/* Demo Section */}
      <section className="landing-page__demo">
        <div className="landing-page__container">
          <div className="landing-page__demo-content">
            <div className="landing-page__demo-text">
              <h2 className="landing-page__demo-title">See it in action</h2>
              <p className="landing-page__demo-description">
                Explore a live demo store to see how your business could look
                with ShopSphere.
              </p>
              <Link
                to="/shop/bk-smart-home/home"
                className="landing-page__btn landing-page__btn--demo"
              >
                <span className="material-symbols-outlined">visibility</span>
                View Demo Shop (BK Smart Home)
              </Link>
            </div>

            <div className="landing-page__demo-visual">
              <div className="landing-page__demo-devices">
                <span className="material-symbols-outlined landing-page__device-icon">
                  devices
                </span>
                <p className="landing-page__device-text">
                  Works on all devices
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="landing-page__cta-section">
        <div className="landing-page__container">
          <div className="landing-page__cta-box">
            <h2 className="landing-page__cta-title">Ready to start selling?</h2>
            <p className="landing-page__cta-description">
              Join thousands of merchants who trust ShopSphere to power their
              online stores.
            </p>
            <button
              className="landing-page__btn landing-page__btn--cta-white"
              onClick={handleStartTrial}
            >
              Get Started Free
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-page__footer">
        <div className="landing-page__container">
          <div className="landing-page__footer-content">
            {/* Footer Brand */}
            <div className="landing-page__footer-brand">
              <Link to="/" className="landing-page__footer-logo">
                <span className="material-symbols-outlined">storefront</span>
                <span>ShopSphere</span>
              </Link>
              <p className="landing-page__footer-tagline">
                Build your dream store in seconds
              </p>
            </div>

            {/* Footer Links */}
            <div className="landing-page__footer-links">
              <div className="landing-page__footer-column">
                <h4 className="landing-page__footer-heading">Product</h4>
                <a href="#features" className="landing-page__footer-link">
                  Features
                </a>
                <a href="#pricing" className="landing-page__footer-link">
                  Pricing
                </a>
                <Link
                  to="/shop/bk-smart-home/home"
                  className="landing-page__footer-link"
                >
                  Demo
                </Link>
              </div>

              <div className="landing-page__footer-column">
                <h4 className="landing-page__footer-heading">Company</h4>
                <a href="#about" className="landing-page__footer-link">
                  About
                </a>
                <a href="#blog" className="landing-page__footer-link">
                  Blog
                </a>
                <a href="#contact" className="landing-page__footer-link">
                  Contact
                </a>
              </div>

              <div className="landing-page__footer-column">
                <h4 className="landing-page__footer-heading">Resources</h4>
                <a href="#docs" className="landing-page__footer-link">
                  Documentation
                </a>
                <a href="#support" className="landing-page__footer-link">
                  Support
                </a>
                <a href="#api" className="landing-page__footer-link">
                  API
                </a>
              </div>
            </div>
          </div>

          {/* Footer Bottom */}
          <div className="landing-page__footer-bottom">
            <p className="landing-page__copyright">
              © 2025 ShopSphere. All rights reserved.
            </p>
            <div className="landing-page__social">
              <a href="#twitter" className="landing-page__social-link">
                <span className="material-symbols-outlined">tag</span>
              </a>
              <a href="#facebook" className="landing-page__social-link">
                <span className="material-symbols-outlined">public</span>
              </a>
              <a href="#linkedin" className="landing-page__social-link">
                <span className="material-symbols-outlined">work</span>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
    </>
  );
};

export default LandingPage;
