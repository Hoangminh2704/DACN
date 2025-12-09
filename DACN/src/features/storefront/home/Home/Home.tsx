// import React from "react";
import Header from "@shared/components/layout/Header/Header";
import Slides from "@shared/components/ui/Slides/Slides";
import Banner from "@shared/components/ui/Banner/Banner";
import Product from "@shared/components/ui/Product/Product";
import HorizontalBanner from "../components/Horizontal_banner/Horizontal_banner";
import BestSellingProduct from "../components/BestSellingProduct/BestSellingProduct";
import Brand from "@shared/components/ui/Brand/Brand";
import Discount from "@shared/components/ui/Discount/Discount";
import Role from "@shared/components/ui/Role/Role";
import Footer from "@shared/components/layout/Footer/Footer";

function Home() {
  return (
    <>
      <Header />
      <Slides />
      <Banner />
      <Product />
      <HorizontalBanner />
      <BestSellingProduct />
      <Brand />
      <Discount />
      <Role />
      <Footer />
    </>
  );
}

export default Home;
