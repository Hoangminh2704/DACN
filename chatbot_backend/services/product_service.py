import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from config.settings import settings
from services.vector_service import vector_service
from services.price_service import price_service

class ProductService:
    """Xử lý logic tìm kiếm và scoring sản phẩm"""
    
    @staticmethod
    def expand_query(query: str) -> str:
        """Mở rộng query với keywords liên quan"""
        query_lower = query.lower()
        expanded = query
        
        if "chơi game" in query_lower or "gaming" in query_lower:
            expanded += " laptop gaming hiệu năng cao card đồ họa CPU RAM chơi LOL PUBG Valorant mượt"
        
        if "pin trâu" in query_lower or "pin lâu" in query_lower:
            expanded += " battery pin dung lượng cao mAh sạc nhanh"
        
        if "chụp hình" in query_lower or "camera" in query_lower:
            expanded += " camera megapixel zoom chụp ảnh quay video"
        
        if "mỏng nhẹ" in query_lower:
            expanded += " thin light portable nhẹ di động"
        
        if "văn phòng" in query_lower or "học tập" in query_lower:
            expanded += " office productivity làm việc học tập"
        
        return expanded
    
    @staticmethod
    def calculate_relevance_score(query: str, doc_content: str, has_price_filter: bool = False) -> int:
        """Tính điểm relevance cho sản phẩm"""
        query_lower = query.lower()
        content = doc_content.lower()
        score = 0
        
        # Base score: từng từ khóa match
        query_words = query_lower.split()
        for word in query_words:
            if word in content:
                score += 10
        
        # Bonus: match category
        if "laptop" in query_lower and "laptop" in content:
            score += 20
        if "điện thoại" in query_lower and ("điện thoại" in content or "smartphone" in content):
            score += 20
        
        # Bonus: match use case
        if "chơi game" in query_lower and "gaming" in content:
            score += 30
        if "pin trâu" in query_lower and "pin" in content:
            score += 30
        
        # Bonus: giá phù hợp
        if has_price_filter:
            score += 15
        
        return score
    
    @staticmethod
    def search_products(query: str, store_id: str = None, limit: int = 10):
        """
        Tìm kiếm semantic với price filtering + STORE FILTERING
        
        Args:
            query: Câu truy vấn
            store_id: ID của shop (nếu có, chỉ search trong shop đó)
            limit: Số lượng kết quả
        
        Returns: {"products": [...], "total": int, "price_filters": {...}}
        """
        # 1. Phân tích giá
        price_filters = price_service.extract_price_from_query(query)
        print(f"[Product Service] Price filters: {price_filters}")
        
        # 2. Mở rộng query
        expanded_query = ProductService.expand_query(query)
        print(f"[Product Service] Expanded query: '{expanded_query}'")
        
        # 3. Vector search (với hoặc không filter theo shop)
        if store_id:
            print(f"[Product Service] Searching in store: {store_id}")
            results = vector_service.similarity_search_by_store(
                expanded_query, 
                store_id=store_id,  # ◄─── Filter theo shop
                k=limit * 2
            )
        else:
            print("[Product Service] Searching in all stores")
            results = vector_service.similarity_search(expanded_query, k=limit * 2)
        
        # 4. Filter & Score
        products = []
        seen_ids = set()
        
        for doc in results:
            metadata = doc.metadata
            product_id = metadata.get("id")
            product_price = metadata.get("price", 0)
            
            if not product_id or product_id in seen_ids:
                continue
            
            # Filter theo giá
            if price_filters and not price_service.is_price_in_range(product_price, price_filters):
                continue
            
            # Tính score
            score = ProductService.calculate_relevance_score(
                query, 
                doc.page_content, 
                bool(price_filters)
            )
            
            # Chỉ lấy sản phẩm có score đủ cao
            if score >= settings.MIN_RELEVANCE_SCORE:
                seen_ids.add(product_id)
                products.append({
                    "id": product_id,
                    "name": metadata.get("productName", ""),
                    "category": metadata.get("category", ""),
                    "price": product_price,
                    "imageUrl": metadata.get("imageUrl", ""),
                    "rating": metadata.get("rating", 0),
                    "relevance_score": score,
                    "snippet": doc.page_content[:200]
                })
        
        # 5. Sort & Limit
        products = sorted(products, key=lambda x: x["relevance_score"], reverse=True)[:limit]
        
        return {
            "products": products,
            "total": len(products),
            "price_filters": price_filters,
            "store_filtered": bool(store_id)
        }

product_service = ProductService()
