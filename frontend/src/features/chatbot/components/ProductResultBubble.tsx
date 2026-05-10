import React from "react";
import { Link } from "react-router-dom";
import ChatMessageBubble from "./ChatMessageBubble";
import "../ChatbotWidget.css";

export type Product = {
  id: number | string;
  name: string;
  price: number;
  imageUrl?: string;
  score?: number | null;
  slug?: string;
  link?: string;
};

const ProductResultBubble: React.FC<{ products: Product[] }> = ({
  products,
}) => {
  // 🔥 FIX: Get shop slug from current URL
  const currentPath = window.location.pathname;
  const pathParts = currentPath.split("/");
  const shopIndex = pathParts.indexOf("shop");
  const shopSlug =
    shopIndex >= 0 && pathParts[shopIndex + 1]
      ? pathParts[shopIndex + 1]
      : localStorage.getItem("last_visited_shop_slug") || "";

  return (
    <ChatMessageBubble sender="bot">
      <div className="product-results">
        {products.map((p) => (
          <div key={p.id} className="product-card">
            <div className="product-image-wrapper">
              <img src={p.imageUrl || "/placeholder.png"} alt={p.name} />
            </div>
            <div className="product-info">
              <div className="product-name">{p.name}</div>
              <div className="product-price">
                {new Intl.NumberFormat("vi-VN", {
                  style: "currency",
                  currency: "VND",
                }).format(p.price)}
              </div>
              <div className="product-actions">
                {(() => {
                  const to = (() => {
                    if (p.link) {
                      return p.link.startsWith("http")
                        ? p.link
                        : `/${p.link.replace(/^\/+/, "")}`;
                    }
                    const productSlug = p.slug || p.id;
                    return shopSlug
                      ? `/shop/${shopSlug}/product/${productSlug}`
                      : `/product/${productSlug}`;
                  })();

                  if (to.startsWith("http")) {
                    return (
                      <a
                        className="btn"
                        href={to}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View product
                      </a>
                    );
                  }

                  return (
                    <Link className="btn" to={to}>
                      View product
                    </Link>
                  );
                })()}
              </div>
            </div>
          </div>
        ))}
      </div>
    </ChatMessageBubble>
  );
};

export default ProductResultBubble;
