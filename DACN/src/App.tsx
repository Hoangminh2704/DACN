import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./index.css";
import Home from "./Pages/Home/Home";
import Auth from "./Pages/Auth/Auth";
import About from "./Pages/About/About";
import Contact from "./Pages/Contact/Contact";
import Production from "./Pages/Production/Production";
import ProductDetail from "./Pages/ProductDetail/ProductDetail";
import Cart from "./Pages/Cart/Cart";
import OrderPage from "./Pages/Order/Order";
import Promotion from "./Pages/Promotion/Promotion";
import { ChatbotWidget } from "./Component/ChatbotWidget";
import AdminLayout from "./Pages/admin/AdminLayout";
import Dashboard from "./Component/admin/content/dashBoard/dashBoard";
import ProductManager from "./Component/admin/content/productManager/productManager";
import Order from "./Component/admin/content/order/Order";
import Customer from "./Component/admin/content/customer/Customer";
import { StoreProvider } from "./context/StoreContext";

// Tạm thời tạo Landing Page đơn giản (sau này bạn tạo component riêng)
const LandingPagePlatform = () => (
  <div style={{ padding: "50px", textAlign: "center" }}>
    <h1>🚀 Tạo Website Bán Hàng Trong 30 Giây</h1>
    <p>Nền tảng SaaS giúp bạn mở shop online chuyên nghiệp</p>
    <a
      href="/shop/bk-smart-home/home"
      style={{ color: "blue", textDecoration: "underline" }}
    >
      👉 Xem Demo: BK Smart Home
    </a>
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <Routes>
          {/* 1. TRANG LANDING PAGE (Trang chủ của Sàn - Nơi quảng cáo "Tạo web trong 30s") */}
          <Route path="/" element={<LandingPagePlatform />} />

          {/* 2. CÁC TRANG CỦA SHOP (Bắt đầu bằng /shop/:slug) */}
          {/* Ví dụ: /shop/bk-smart-home/home */}
          <Route path="/shop/:slug/home" element={<Home />} />
          <Route path="/shop/:slug/products" element={<Production />} />
          <Route path="/shop/:slug/product/:id" element={<ProductDetail />} />
          <Route path="/shop/:slug/about" element={<About />} />
          <Route path="/shop/:slug/contact" element={<Contact />} />
          <Route path="/shop/:slug/cart" element={<Cart />} />
          <Route path="/shop/:slug/orders" element={<OrderPage />} />
          <Route path="/shop/:slug/promotion" element={<Promotion />} />
          <Route path="/shop/:slug/auth" element={<Auth />} />
          <Route path="/shop/:slug" element={<Navigate to="home" replace />} />

          {/* 3. Admin Routes - ĐÃ ĐƯỢC BỌC TRONG StoreProvider */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="products" element={<ProductManager />} />
            <Route path="categories" element={<div>Categories Page</div>} />
            <Route path="orders" element={<Order />} />
            <Route path="customers" element={<Customer />} />
            <Route path="analytics" element={<div>Analytics Page</div>} />
            <Route path="settings" element={<div>Settings Page</div>} />
          </Route>

          {/* 4. Redirect unknown routes */}
          <Route
            path="*"
            element={
              <div>
                Page Not Found - <a href="/">Go to Home</a>
              </div>
            }
          />
        </Routes>

        {/* Chatbot (ẩn với admin và auth) */}
        {!window.location.pathname.startsWith("/admin") &&
          !window.location.pathname.includes("/auth") && <ChatbotWidget />}
      </StoreProvider>
    </BrowserRouter>
  );
}

export default App;
