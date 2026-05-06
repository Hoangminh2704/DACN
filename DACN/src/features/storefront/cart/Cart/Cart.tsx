// import React from "react";
import Header from "@shared/components/layout/Header/Header";
import Direction from "@shared/components/layout/Direction/Direction";
import Footer from "@shared/components/layout/Footer/Footer";
import CartComponent from "@features/storefront/cart/components/Cart/Cart";
import { Helmet } from "react-helmet-async";

function Cart() {
  return (
    <>
      <Helmet>
        <title>Giỏ Hàng | ShopSphere - Xem và quản lý giỏ hàng</title>
        <meta name="description" content="Xem toàn bộ sản phẩm trong giỏ hàng của bạn. Kiểm tra số lượng, cập nhật hoặc tiến hành thanh toán ngay." />
      </Helmet>
      <Header />
      <Direction directions="Giỏ hàng" />
      <CartComponent />
      <Footer />
    </>
  );
}

export default Cart;
