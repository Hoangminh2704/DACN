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

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* User Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/production" element={<Production />} />
        <Route path="/product/:id" element={<ProductDetail />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/order" element={<OrderPage />} />
        <Route path="/promotion" element={<Promotion />} />
        <Route path="/auth" element={<Auth />} />

        {/* Admin Routes */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<ProductManager />} />
          <Route path="categories" element={<div>Categories Page</div>} />
          <Route path="orders" element={<Order />} />
          <Route path="customers" element={<Customer />} />
          <Route path="analytics" element={<div>Analytics Page</div>} />
          <Route path="settings" element={<div>Settings Page</div>} />
        </Route>

        {/* Redirect unknown routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* ChatbotWidget chỉ hiển thị cho user và không hiển thị trên trang /auth */}
      {!window.location.pathname.startsWith("/admin") && !window.location.pathname.startsWith("/auth") && <ChatbotWidget />}
    </BrowserRouter>
  );
}

export default App;
