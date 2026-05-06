import Header from "@shared/components/layout/Header/Header";
import Footer from "@shared/components/layout/Footer/Footer";
import Direction from "@shared/components/layout/Direction/Direction";
import Discount from "@shared/components/ui/Discount/Discount";
import Role from "@shared/components/ui/Role/Role";
import PromoSpecial from "@shared/components/ui/PromoSpecial/PromoSpecial";
import Slides from "@shared/components/ui/Slides/Slides";
import PromoProduct from "../components/PromoProduct/PromoProduct";
import { Helmet } from "react-helmet-async";
function Promotion() {
  return (
    <>
      <Helmet>
        <title>Khuyến Mãi | ShopSphere - Ưu đãi hấp dẫn</title>
        <meta name="description" content="Khám phá các chương trình khuyến mãi và ưu đãi đặc biệt tại ShopSphere. Giảm giá sốc, freeship và nhiều phần quà hấp dẫn." />
      </Helmet>
      <Header />
      <Slides />
      <Direction directions="Khuyến mãi" />
      <PromoSpecial />
      <PromoProduct />
      <Discount />
      <Role />
      <Footer />
    </>
  );
}
export default Promotion;
