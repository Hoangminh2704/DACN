// HomePage Component - Dynamic Layout Rendering
// File: src/features/storefront/pages/HomePage.tsx

import React, { useEffect, useState } from "react";

// Import your existing components
// Adjust paths based on your project structure
import HeroBanner from "@/features/storefront/components/HeroBanner";
import ProductList from "@/features/storefront/components/ProductList";
import BlogSection from "@/features/storefront/components/BlogSection";
import CategoryShowcase from "@/features/storefront/components/CategoryShowcase";
import PromotionalBanner from "@/features/storefront/components/PromotionalBanner";
import Testimonials from "@/features/storefront/components/Testimonials";
import Newsletter from "@/features/storefront/components/Newsletter";

// Layout configuration interface
interface LayoutSection {
  id: string;
  visible: boolean;
  order: number;
}

interface HomePageProps {
  layoutConfig?: LayoutSection[]; // Optional prop, will fetch from API if not provided
  storeId?: string;
}

const HomePage: React.FC<HomePageProps> = ({
  layoutConfig: propLayoutConfig,
  storeId,
}) => {
  const [layoutConfig, setLayoutConfig] = useState<LayoutSection[]>(
    propLayoutConfig || []
  );
  const [loading, setLoading] = useState(!propLayoutConfig);
  const [error, setError] = useState<string>("");

  const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";
  const currentStoreId = storeId || localStorage.getItem("storeId") || "";

  // Fetch layout configuration if not provided via props
  useEffect(() => {
    if (propLayoutConfig) {
      setLayoutConfig(propLayoutConfig);
      setLoading(false);
      return;
    }

    const fetchLayoutConfig = async () => {
      if (!currentStoreId) {
        setError("Store ID not found");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `${API_BASE}/api/store/${currentStoreId}/layout`
        );
        const data = await response.json();

        if (data.success && Array.isArray(data.data)) {
          // Sort by order
          const sortedConfig = data.data
            .filter((section: LayoutSection) => section.visible) // Only visible sections
            .sort((a: LayoutSection, b: LayoutSection) => a.order - b.order);

          setLayoutConfig(sortedConfig);
        } else {
          setError("Failed to load layout configuration");
        }
      } catch (err) {
        console.error("Error fetching layout config:", err);
        setError("Failed to load page layout");
      } finally {
        setLoading(false);
      }
    };

    fetchLayoutConfig();
  }, [propLayoutConfig, currentStoreId, API_BASE]);

  // Render section based on ID
  const renderSection = (section: LayoutSection) => {
    // Only render if visible
    if (!section.visible) return null;

    switch (section.id) {
      case "hero-banner":
        return <HeroBanner key={section.id} />;

      case "new-arrivals":
        return <ProductList key={section.id} title="Hàng mới về" type="new" />;

      case "featured-products":
        return (
          <ProductList
            key={section.id}
            title="Sản phẩm nổi bật"
            type="featured"
          />
        );

      case "blog-section":
        return <BlogSection key={section.id} />;

      case "category-showcase":
        return <CategoryShowcase key={section.id} />;

      case "promotional-banner":
        return <PromotionalBanner key={section.id} />;

      case "testimonials":
        return <Testimonials key={section.id} />;

      case "newsletter":
        return <Newsletter key={section.id} />;

      default:
        console.warn(`Unknown section ID: ${section.id}`);
        return null;
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center text-red-600">
          <p className="text-xl font-semibold">⚠️ {error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Reload Page
          </button>
        </div>
      </div>
    );
  }

  // Main render
  return (
    <div className="home-page">
      {layoutConfig.length > 0 ? (
        layoutConfig.map((section) => renderSection(section))
      ) : (
        <div className="text-center py-12 text-gray-500">
          <p>No sections configured for this store.</p>
        </div>
      )}
    </div>
  );
};

export default HomePage;

// ==============================================================
// Alternative: Simplified Version (Without API Fetch)
// ==============================================================

export const SimpleHomePage: React.FC<{ layoutConfig: LayoutSection[] }> = ({
  layoutConfig,
}) => {
  const renderSection = (section: LayoutSection) => {
    if (!section.visible) return null;

    switch (section.id) {
      case "hero-banner":
        return <HeroBanner key={section.id} />;
      case "new-arrivals":
        return <ProductList key={section.id} title="Hàng mới về" type="new" />;
      case "featured-products":
        return (
          <ProductList
            key={section.id}
            title="Sản phẩm nổi bật"
            type="featured"
          />
        );
      case "blog-section":
        return <BlogSection key={section.id} />;
      default:
        return null;
    }
  };

  return (
    <div className="home-page">
      {layoutConfig
        .filter((section) => section.visible)
        .sort((a, b) => a.order - b.order)
        .map((section) => renderSection(section))}
    </div>
  );
};

// ==============================================================
// Alternative: With Section Wrapper (for analytics/styling)
// ==============================================================

export const HomePageWithWrapper: React.FC<{
  layoutConfig: LayoutSection[];
}> = ({ layoutConfig }) => {
  const renderSection = (section: LayoutSection) => {
    if (!section.visible) return null;

    let Component = null;

    switch (section.id) {
      case "hero-banner":
        Component = <HeroBanner />;
        break;
      case "new-arrivals":
        Component = <ProductList title="Hàng mới về" type="new" />;
        break;
      case "featured-products":
        Component = <ProductList title="Sản phẩm nổi bật" type="featured" />;
        break;
      case "blog-section":
        Component = <BlogSection />;
        break;
      default:
        return null;
    }

    return (
      <section
        key={section.id}
        id={`section-${section.id}`}
        className="section-container"
        data-section={section.id}
        data-order={section.order}
      >
        {Component}
      </section>
    );
  };

  return (
    <div className="home-page">
      {layoutConfig
        .filter((section) => section.visible)
        .sort((a, b) => a.order - b.order)
        .map((section) => renderSection(section))}
    </div>
  );
};
