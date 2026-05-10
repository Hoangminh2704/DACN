import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "@styles/index.css";

// Landing & Auth
import LandingPage from "@features/landing/LandingPage/LandingPage";
import MarketplacePage from "@features/marketplace/MarketplacePage/MarketplacePage";
import Login from "@features/auth/components/LoginForm/Login";
import RegisterMerchant from "@features/auth/components/RegisterMerchantForm/RegisterMerchant";
import Auth from "@features/auth/pages/Auth/Auth";
import ForgotPassword from "@features/auth/pages/ForgotPassword/ForgotPassword";
import ResetPassword from "@features/auth/pages/ResetPassword/ResetPassword";

// Storefront Pages
import Home from "@features/storefront/home/Home/Home";
import Production from "@features/storefront/products/Production/Production";
import ProductDetail from "@features/storefront/products/detail/ProductDetail";
import About from "@features/storefront/about/About/About";
import Contact from "@features/storefront/contact/Contact/Contact";
import Cart from "@features/storefront/cart/Cart/Cart";
import OrderPage from "@features/storefront/orders/Order/Order";
import Promotion from "@features/storefront/promotion/Promotion/Promotion";

// Customer Orders
import MyOrders from "@features/orders/MyOrders/MyOrders";
import OrderDetail from "@features/orders/OrderDetail/OrderDetail";

// Customer Account
import CustomerLayout from "@features/customer/layout/CustomerLayout";
import Profile from "@features/customer/profile/Profile";
import AddressList from "@features/customer/addresses/AddressList";
import OrderHistory from "@features/customer/orders/OrderHistory";
import ChangePassword from "@features/customer/password/ChangePassword";

// Admin
import AdminLayout from "@features/admin/layout/admin/AdminLayout";
import Dashboard from "@features/admin/dashboard/dashBoard/dashBoard";
import ProductManager from "@features/admin/products/productManager/productManager";
import CategoryManager from "@features/admin/categories/CategoryManager";
import ShopPolicyPage from "@features/admin/policies/ShopPolicyPage";
import OrderList from "@features/admin/orders/OrderList/OrderList";
import AdminOrderDetail from "@features/admin/orders/OrderDetail/OrderDetail";
import Customer from "@features/admin/customers/customer/Customer";
import Appearance from "@features/admin/settings/appearance/AppearanceNew";
import Settings from "@features/admin/settings/general/Settings";
import LayoutManager from "@features/admin/settings/layout/LayoutManager";
import ChatbotSettings from "@features/admin/settings/chatbot/ChatbotSettings";
import SelectShop from "@features/admin/pages/SelectShop/SelectShop";

// Chatbot
import { ChatbotWidget } from "@features/chatbot/ChatbotWidget";

// Contexts
import { StoreProvider } from "@shared/contexts/StoreContext";
import { AdminProvider } from "@shared/contexts/AdminContext";

function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <Routes>
          {/* 1. TRANG LANDING PAGE (Trang chủ của Sàn - Nơi quảng cáo "Tạo web trong 30s") */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/landing" element={<LandingPage />} />
          {/* 1.5. AUTH ROUTES (Login & Register) - KHÔNG BỌC TRONG StoreProvider */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<RegisterMerchant />} />
          <Route path="/auth/login" element={<Login />} /> {/* Alias */}
          <Route
            path="/auth/register-merchant"
            element={<RegisterMerchant />}
          />{" "}
          {/* Alias */}
          <Route path="/auth/forgot-password" element={<ForgotPassword />} />
          <Route path="/auth/reset-password" element={<ResetPassword />} />
          {/* 1.6. CUSTOMER ORDER HISTORY (Global routes - NOT shop-specific) */}
          <Route path="/my-orders" element={<MyOrders />} />
          <Route path="/my-orders/:id" element={<OrderDetail />} />
          {/* 1.7. CUSTOMER ACCOUNT (My Account Section) */}
          <Route path="/customer" element={<CustomerLayout />}>
            <Route
              index
              element={<Navigate to="/customer/profile" replace />}
            />
            <Route path="profile" element={<Profile />} />
            <Route path="addresses" element={<AddressList />} />
            <Route path="orders" element={<OrderHistory />} />
            <Route path="password" element={<ChangePassword />} />
          </Route>
          {/* 2. CÁC TRANG CỦA SHOP (Bắt đầu bằng /shop/:slug) */}
          {/* Ví dụ: /shop/bk-smart-home/home */}
          <Route path="/shop/:slug/home" element={<Home />} />
          <Route path="/shop/:slug/products" element={<Production />} />
          {/* 🔥 NEW: SEO-friendly product URL with product name slug */}
          <Route
            path="/shop/:slug/product/:productSlug"
            element={<ProductDetail />}
          />
          <Route path="/shop/:slug/about" element={<About />} />
          <Route path="/shop/:slug/contact" element={<Contact />} />
          <Route path="/shop/:slug/cart" element={<Cart />} />
          <Route path="/shop/:slug/orders" element={<OrderPage />} />
          <Route path="/shop/:slug/promotion" element={<Promotion />} />
          <Route path="/shop/:slug/auth" element={<Auth />} />
          <Route path="/shop/:slug" element={<Navigate to="home" replace />} />
          {/* 3. Admin Shop Selection */}
          <Route path="/admin/select-shop" element={<SelectShop />} />
          {/* 4. Admin Routes - BỌC TRONG AdminProvider */}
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
            <Route path="categories" element={<CategoryManager />} />
            <Route path="policies" element={<ShopPolicyPage />} />
            <Route path="orders" element={<OrderList />} />
            <Route path="orders/:orderId" element={<AdminOrderDetail />} />
            <Route path="customers" element={<Customer />} />
            <Route path="appearance" element={<Appearance />} />
            <Route path="analytics" element={<div>Analytics Page</div>} />
            <Route path="settings" element={<Settings />} />
            <Route path="settings/layout" element={<LayoutManager />} />
            <Route path="settings/chatbot" element={<ChatbotSettings />} />
          </Route>
          {/* 5. Redirect unknown routes */}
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
