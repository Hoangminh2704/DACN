import { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { useParams } from "react-router-dom";
import ProductDetailModern from "@features/storefront/products/components/ProductDetail/ProductDetailModern";
import Header from "@shared/components/layout/Header/Header";
import Direction from "@shared/components/layout/Direction/Direction";
import Footer from "@shared/components/layout/Footer/Footer";
import RelativeProduct from "../components/RelativeProduct/RelativeProduct";
import { extractIdFromSlug } from "@shared/utils/slugUtils";
import { useStore } from "@shared/contexts/StoreContext";

interface ProductDataType {
  id: number;
  productType: string;
  productName: string;
  imageUrl: string;
  oldPrice: number;
  price: number;
  state: string;
  discount?: string;
  order: number;
  type: string;
  description?: string;
  brand: string;
  size: string[];
  color: string[];
  quantity: number;
  rating: {
    rate: number;
    count: number;
  };
  // 🔥 NEW: Hybrid Schema fields
  attributes?: Record<string, string | number | boolean>;
  variants?: Array<{
    id?: string;
    sku: string;
    tier1?: string;
    tier2?: string;
    price: number;
    stock: number;
    imageUrl?: string;
  }>;
}

function ProductDetailPage() {
  const { productSlug } = useParams<{ productSlug: string }>(); // 🔥 Changed from 'id' to 'productSlug'
  const { store } = useStore();
  const [currentProduct, setCurrentProduct] = useState<ProductDataType | null>(
    null
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!productSlug) return;

    // 🔥 Extract product ID from slug (e.g., "ao-thun-cotton-nam-267" → 267)
    const productId = extractIdFromSlug(productSlug);

    if (!productId) {
      console.error("❌ Invalid product slug:", productSlug);
      return;
    }

    // 🔥 NEW: Fetch from real API instead of mock JSON
    const fetchProduct = async () => {
      setLoading(true);
      try {
        if (store && store.id) {
          const res = await fetch(
            `/api/products/${productId}?storeId=${store.id}`
          );

          if (res.ok) {
            const product = await res.json();
            console.log("✅ Fetched product:", product);
            console.log("🔍 Product attributes:", product.attributes);
            console.log("🔍 Product variants:", product.variants);
            console.log("🔍 typeof attributes:", typeof product.attributes);
            console.log("🔍 typeof variants:", typeof product.variants);
            setCurrentProduct(product);
          } else {
            console.error("❌ Product not found");
            setCurrentProduct(null);
          }
        }
      } catch (error) {
        console.error("❌ Error fetching product:", error);
        setCurrentProduct(null);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [productSlug, store]);

  if (loading) {
    return (
      <>
        <Helmet>
          <title>Đang tải sản phẩm... | ShopSphere</title>
        </Helmet>
        <Header />
        <Direction directions="Chi tiết sản phẩm" />
        <div style={{ textAlign: "center", padding: "50px" }}>
          Đang tải thông tin sản phẩm...
        </div>
        <Footer />
      </>
    );
  }

  if (!currentProduct) {
    return (
      <>
        <Helmet>
          <title>Không tìm thấy sản phẩm | ShopSphere</title>
        </Helmet>
        <Header />
        <Direction directions="Chi tiết sản phẩm" />
        <div style={{ textAlign: "center", padding: "50px" }}>
          Không tìm thấy sản phẩm
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>{currentProduct.productName} | ShopSphere</title>
        <meta name="description" content={`Xem chi tiết sản phẩm ${currentProduct.productName}. Giá: ${currentProduct.price?.toLocaleString("vi-VN")} VNĐ. ${currentProduct.description?.slice(0, 120) || ""}`} />
        <meta property="og:title" content={`${currentProduct.productName} | ShopSphere`} />
        {currentProduct.imageUrl && <meta property="og:image" content={currentProduct.imageUrl} />}
        <meta property="og:type" content="product" />
      </Helmet>
      <Header />
      <Direction directions="Chi tiết sản phẩm" />
      <ProductDetailModern product={currentProduct} />
      <RelativeProduct
        currentProductId={currentProduct?.id}
        currentProductType={currentProduct?.type}
      />
      <Footer />
    </>
  );
}
export default ProductDetailPage;
