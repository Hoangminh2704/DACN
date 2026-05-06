import Header from "@shared/components/layout/Header/Header";
import Footer from "@shared/components/layout/Footer/Footer";
import Direction from "@shared/components/layout/Direction/Direction";
import Order from "../components/Order/Order";
import { Helmet } from "react-helmet-async";
function OrderPage() {
  return (
    <>
      <Helmet>
        <title>Đặt Hàng | ShopSphere - Hoàn tất thanh toán</title>
        <meta name="description" content="Hoàn tất đơn hàng của bạn tại ShopSphere. Kiểm tra thông tin, địa chỉ giao hàng và xác nhận thanh toán." />
      </Helmet>
      <Header />
      <Direction directions="Đơn hàng" />
      <Order />
      <Footer />
    </>
);
}

export default OrderPage;
