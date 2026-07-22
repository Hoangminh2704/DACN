// HomePage Component - Simple & Clean Version
// File: src/features/storefront/pages/HomePage.simple.tsx

import React from "react";
import Slides from "../home/components/Slides/Slides";
import BestSellingProduct from "../home/components/BestSellingProduct/BestSellingProduct";
import PromoSpecial from "../home/components/PromoSpecial/PromoSpecial";
import Banner from "../home/components/Banner/Banner";
import HorizontalBanner from "../home/components/Horizontal_banner/Horizontal_banner";

interface LayoutSection {
  id: string;
  visible: boolean;
  order: number;
}

interface HomePageProps {
  layoutConfig: LayoutSection[];
}

const HomePage: React.FC<HomePageProps> = ({ layoutConfig }) => {
  // Render section based on ID
  const renderSection = (section: LayoutSection) => {
    switch (section.id) {
      case "hero-banner":
        return <Slides />;

      case "new-arrivals":
        return <BestSellingProduct />;

      case "featured-products":
        return <PromoSpecial />;

      case "blog-section":
        return <Banner />;

      case "category-showcase":
        return <Banner />;

      case "promotional-banner":
        return <HorizontalBanner />;

      default:
        return null;
    }
  };

  return (
    <div className="home-page">
      {layoutConfig
        .filter((section) => section.visible)
        .sort((a, b) => a.order - b.order)
        .map((section) => (
          <div key={section.id}>{renderSection(section)}</div>
        ))}
    </div>
  );
};

export default HomePage;
