import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./index.css";
import Home from "./Pages/Home/Home";
import Auth from "./Pages/Auth/Auth";
import Login from "./Component/Login/Login"; // Đổi từ Pages sang Component
import RegisterMerchant from "./Component/Register/RegisterMerchant"; // Đổi từ Pages sang Component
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
import { AdminProvider } from "./context/AdminContext"; // Import AdminProvider
import LandingPage from "./Pages/LandingPage/LandingPage"; // Import LandingPage mới

function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <Routes>
          {/* 1. TRANG LANDING PAGE (Trang chủ của Sàn - Nơi quảng cáo "Tạo web trong 30s") */}
          <Route path="/" element={<LandingPage />} />
          {/* 1.5. AUTH ROUTES (Login & Register) - KHÔNG BỌC TRONG StoreProvider */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<RegisterMerchant />} />
          <Route path="/auth/login" element={<Login />} /> {/* Alias */}
          <Route
            path="/auth/register-merchant"
            element={<RegisterMerchant />}
          />{" "}
          {/* Alias */}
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
          {/* 3. Admin Routes - BỌC TRONG AdminProvider */}
          <Route
            path="/admin"
            element={
              <AdminProvider>
                <AdminLayout />
              </AdminProvider>
            }
          >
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
          !window.location.pathname.startsWith("/auth") &&
          !window.location.pathname.startsWith("/login") &&
          !window.location.pathname.startsWith("/register") && (
            <ChatbotWidget />
          )}
      </StoreProvider>
    </BrowserRouter>
  );
}

export default App;
