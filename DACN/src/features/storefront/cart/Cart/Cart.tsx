// import React from "react";
import Header from "@shared/components/layout/Header/Header";
import Direction from "@shared/components/layout/Direction/Direction";
import Footer from "@shared/components/layout/Footer/Footer";
import CartComponent from "@features/storefront/cart/components/Cart/Cart";

function Cart() {
  return (
    <>
      <Header />
      <Direction directions="Giỏ hàng" />
      <CartComponent />
      <Footer />
    </>
  );
}

export default Cart;
