import React from "react";
import ChatMessageBubble from "./ChatMessageBubble";
import "../ChatbotWidget.css";

export type Product = { id: number | string; name: string; price: number; imageUrl?: string; score?: number | null };

const ProductResultBubble: React.FC<{ products: Product[] }> = ({ products }) => {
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
                            <div className="product-price">{new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(p.price)}</div>
                            <div className="product-actions">
                                <a className="btn" href={`/product/${p.id}`}>View product</a>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </ChatMessageBubble>
    );
};

export default ProductResultBubble;
