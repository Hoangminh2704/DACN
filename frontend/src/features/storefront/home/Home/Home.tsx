import { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import Header from "@shared/components/layout/Header/Header";
import Slides from "@shared/components/ui/Slides/Slides";
import Banner from "@shared/components/ui/Banner/Banner";
import Product from "@shared/components/ui/Product/Product";
// import HorizontalBanner from "../components/Horizontal_banner/Horizontal_banner";
import BestSellingProduct from "../components/BestSellingProduct/BestSellingProduct";
// import Brand from "@shared/components/ui/Brand/Brand";
import Discount from "@shared/components/ui/Discount/Discount";
import Role from "@shared/components/ui/Role/Role";
import Footer from "@shared/components/layout/Footer/Footer";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

interface LayoutSection {
  id: string;
  name: string;
  visible: boolean;
  order: number;
}

// Component mapping
const SECTION_COMPONENTS: Record<string, React.FC> = {
  slides: Slides,
  banner: Banner,
  product: Product,
  // horizontalBanner: HorizontalBanner,
  bestSelling: BestSellingProduct,
  discount: Discount,
  role: Role,
};

// Default layout (fallback)
const DEFAULT_LAYOUT: LayoutSection[] = [
  { id: "slides", name: "Slides", visible: true, order: 1 },
  { id: "banner", name: "Banner", visible: true, order: 2 },
  { id: "product", name: "Product", visible: true, order: 3 },
  {
    id: "horizontalBanner",
    name: "Horizontal Banner",
    visible: true,
    order: 4,
  },
  { id: "bestSelling", name: "Best Selling", visible: true, order: 5 },
  { id: "discount", name: "Discount", visible: true, order: 6 },
  { id: "role", name: "Role", visible: true, order: 7 },
];

function Home() {
  const [layout, setLayout] = useState<LayoutSection[]>(DEFAULT_LAYOUT);

  useEffect(() => {
    const fetchLayout = async () => {
      try {
        const storeId = localStorage.getItem("storeId");
        if (!storeId) return;

        const response = await fetch(
          `${API_BASE}/api/store/${storeId}/layout?page=home`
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
        <title>Trang Chủ | ShopSphere - Cửa hàng trực tuyến</title>
        <meta name="description" content="Khám phá các sản phẩm chất lượng, khuyến mãi hấp dẫn và nhiều ưu đãi đặc biệt tại cửa hàng trực tuyến ShopSphere." />
      </Helmet>
      <Header />
      {visibleSections.map((section) => {
        const Component = SECTION_COMPONENTS[section.id];
        return Component ? <Component key={section.id} /> : null;
      })}
      <Footer />
    </>
  );
}
export default Home;
