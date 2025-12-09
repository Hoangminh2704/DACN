import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import ProductDetail from "@features/storefront/products/components/ProductDetail/ProductDetail";
import Header from "@shared/components/layout/Header/Header";
import Direction from "@shared/components/layout/Direction/Direction";
import Footer from "@shared/components/layout/Footer/Footer";
import DescriptionDetail from "../components/Description__Detail/Description__Detail";
import RelativeProduct from "../components/RelativeProduct/RelativeProduct";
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
}
function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [currentProduct, setCurrentProduct] = useState<ProductDataType | null>(
    null
  );

  useEffect(() => {
    if (id) {
      fetch("/src/data/products.json")
        .then((response) => response.json())
        .then((data: ProductDataType[]) => {
          const product = data.find((p) => p.id === parseInt(id));
          setCurrentProduct(product || null);
        })
        .catch((error) => {
          console.error(error);
        });
    }
  }, [id]);

  return (
    <>
      <Header />
      <Direction directions="Chi tiết sản phẩm" />
      <ProductDetail product={currentProduct} />
      <DescriptionDetail />
      <RelativeProduct
        currentProductId={currentProduct?.id}
        currentProductType={currentProduct?.type}
      />
      <Footer />
    </>
  );
}
export default ProductDetailPage;
