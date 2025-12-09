import Header from "@shared/components/layout/Header/Header";
import Footer from "@shared/components/layout/Footer/Footer";
import Direction from "@shared/components/layout/Direction/Direction";
import Discount from "@shared/components/ui/Discount/Discount";
import Role from "@shared/components/ui/Role/Role";
import PromoSpecial from "@shared/components/ui/PromoSpecial/PromoSpecial";
import Slides from "@shared/components/ui/Slides/Slides";
import PromoProduct from "../components/PromoProduct/PromoProduct";
function Promotion() {
  return (
    <>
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
