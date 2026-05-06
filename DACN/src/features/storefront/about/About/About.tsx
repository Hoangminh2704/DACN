import { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import Header from "@shared/components/layout/Header/Header";
import Direction from "@shared/components/layout/Direction/Direction";
// import Brand from "@shared/components/ui/Brand/Brand";
import Discount from "@shared/components/ui/Discount/Discount";
import Role from "@shared/components/ui/Role/Role";
import Footer from "@shared/components/layout/Footer/Footer";
import AboutBanner from "@features/storefront/about/components/AboutBanner/AboutBanner";
import AboutSystem from "@features/storefront/about/components/AboutSystem/AboutSystem";
import AboutField from "@features/storefront/about/components/AboutField/AboutField";
import AboutProcess from "@features/storefront/about/components/AboutProcess/AboutProcess";
import AboutSlides from "@features/storefront/about/components/AboutSlides/AboutSlides";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

interface LayoutSection {
  id: string;
  name: string;
  visible: boolean;
  order: number;
}

// Component mapping
const SECTION_COMPONENTS: Record<string, React.FC> = {
  aboutBanner: AboutBanner,
  aboutSystem: AboutSystem,
  aboutField: AboutField,
  aboutProcess: AboutProcess,
  aboutSlides: AboutSlides,
  discount: Discount,
  role: Role,
};

// Default layout (fallback)
const DEFAULT_LAYOUT: LayoutSection[] = [
  { id: "aboutBanner", name: "About Banner", visible: true, order: 1 },
  { id: "aboutSystem", name: "About System", visible: true, order: 2 },
  { id: "aboutField", name: "Field Section", visible: true, order: 3 },
  { id: "aboutProcess", name: "Process Section", visible: true, order: 4 },
  { id: "aboutSlides", name: "About Slides", visible: true, order: 5 },
  { id: "discount", name: "Discount Section", visible: true, order: 6 },
  { id: "role", name: "Role/Team Section", visible: true, order: 7 },
];

function About() {
  const [layout, setLayout] = useState<LayoutSection[]>(DEFAULT_LAYOUT);

  useEffect(() => {
    const fetchLayout = async () => {
      try {
        const storeId = localStorage.getItem("storeId");
        if (!storeId) return;

        const response = await fetch(
          `${API_BASE}/api/store/${storeId}/layout?page=about`
        );

        if (response.ok) {
          const data = await response.json();
          if (data.layoutConfig && Array.isArray(data.layoutConfig)) {
            setLayout(data.layoutConfig);
          }
        }
      } catch (error) {
        console.error("Failed to fetch layout config:", error);
      }
    };

    fetchLayout();
  }, []);

  // Filter visible sections and sort by order
  const visibleSections = layout
    .filter((section) => section.visible)
    .sort((a, b) => a.order - b.order);

  return (
    <>
      <Helmet>
        <title>Về Chúng Tôi | ShopSphere - Cửa hàng trực tuyến</title>
        <meta name="description" content="Tìm hiểu về ShopSphere - nền tảng tạo website bán hàng trực tuyến. Câu chuyện, sứ mệnh và đội ngũ phát triển." />
      </Helmet>
      <Header />
      <Direction directions="Giới thiệu" />
      {visibleSections.map((section) => {
        const Component = SECTION_COMPONENTS[section.id];
        return Component ? <Component key={section.id} /> : null;
      })}
      <Footer />
    </>
  );
};

export default About;
