import Header from "@shared/components/layout/Header/Header";
import Direction from "@shared/components/layout/Direction/Direction";
import Brand from "@shared/components/ui/Brand/Brand";
import Discount from "@shared/components/ui/Discount/Discount";
import Role from "@shared/components/ui/Role/Role";
import Footer from "@shared/components/layout/Footer/Footer";
import AboutBanner from "@features/storefront/about/components/AboutBanner/AboutBanner";
import AboutSystem from "@features/storefront/about/components/AboutSystem/AboutSystem";
import AboutField from "@features/storefront/about/components/AboutField/AboutField";
import AboutProcess from "@features/storefront/about/components/AboutProcess/AboutProcess";
import AboutSlides from "@features/storefront/about/components/AboutSlides/AboutSlides";

function About() {
  return (
    <>
      <Header />
      <Direction directions="Giới thiệu" />
      <AboutBanner />
      <AboutSystem />
      <AboutField />
      <AboutProcess />
      <AboutSlides />
      <Brand />
      <Discount />
      <Role />
      <Footer />
    </>
  );
}

export default About;
