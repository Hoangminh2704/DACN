import Header from "@shared/components/layout/Header/Header";
import Footer from "@shared/components/layout/Footer/Footer";
import Direction from "@shared/components/layout/Direction/Direction";
import Order from "../components/Order/Order";
function OrderPage() {
  return (
    <>
      <Header />
      <Direction directions="Đơn hàng" />
      <Order />
      <Footer />
    </>
  );
}

export default OrderPage;
