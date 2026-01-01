// HomePage Component - Simple & Clean Version
// File: src/features/storefront/pages/HomePage.simple.tsx

import React from "react";
import HeroBanner from "@/components/HeroBanner";
import ProductList from "@/components/ProductList";
import BlogSection from "@/components/BlogSection";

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
        return <HeroBanner />;

      case "new-arrivals":
        return <ProductList title="Hàng mới về" />;

      case "featured-products":
        return <ProductList title="Sản phẩm nổi bật" />;

      case "blog-section":
        return <BlogSection />;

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
