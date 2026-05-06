import Header from "@shared/components/layout/Header/Header";
import Footer from "@shared/components/layout/Footer/Footer";
import Direction from "@shared/components/layout/Direction/Direction";
import ContactComponent from "../components/Contact/Contact";
import { Helmet } from "react-helmet-async";
function Contact() {
  return (
    <>
      <Helmet>
        <title>Liên Hệ | ShopSphere - Gửi yêu cầu hỗ trợ</title>
        <meta name="description" content="Liên hệ với ShopSphere để được hỗ trợ về sản phẩm, đơn hàng và các vấn đề khác. Chúng tôi sẵn sàng giúp đỡ bạn 24/7." />
      </Helmet>
      <Header />
      <Direction directions="Liên hệ" />
      <ContactComponent />
      <Footer />
    </>
  );
}

export default Contact;
