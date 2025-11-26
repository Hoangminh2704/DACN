import React, { useEffect, useState } from "react";
import "./BestSellingProduct.scss";
import Card from "../Card/Card";
import { useNavigate } from "react-router-dom";

interface ProductData {
  id: number;
  productType: string;
  productName: string;
  imageUrl: string;
  oldPrice: number;
  price: number;
  state: string;
  discount?: string;
  order: number;
}

const BestSellingProduct: React.FC = () => {
  const [products, setProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const handleProductClick = (id: number) => {
    navigate(`/product/${id}`);
  };
  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        // Fetch best selling products (có thể thêm sort param)
        const res = await fetch("/api/products?limit=6&sort=bestselling");
        const body = await res.json();

        let data: any[] = [];
        if (Array.isArray(body)) {
          data = body;
        } else if (body && Array.isArray(body.products)) {
          data = body.products;
        }

        // Map data tương tự Product.tsx
        const mappedProducts = data.slice(0, 6).map((p: any) => ({
          id: p.id,
          productType: p.productType || p.category || "",
          productName: p.productName || p.name || "",
          imageUrl: p.imageUrl || p.image || "",
          price: Number(p.price || 0),
          oldPrice: Number(p.oldPrice || 0),
          discount: p.discount,
          state: p.state || (p.quantity > 0 ? "available" : "sold"),
          order: p.order || 0,
          type: p.type || p.productType || "",
          brand: p.brand || "",
          size: Array.isArray(p.size) ? p.size : [],
          color: Array.isArray(p.color) ? p.color : p.color ? [p.color] : [],
          quantity: Number(p.quantity || 0),
          description: p.description || "",
          rating: p.rating || { rate: 0, count: 0 },
        }));

        setProducts(mappedProducts);
      } catch (error) {
        console.error("Error fetching best selling products:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  return (
    <div className="best-selling-product">
      <div className="bestSelling__header">Sản phẩm bán chạy</div>
      <div className="product-list">
        {loading ? (
          <div>Đang tải sản phẩm...</div>
        ) : (
          products.map((product) => <Card key={product.id} product={product} />)
        )}
      </div>
    </div>
  );
};

export default BestSellingProduct;
