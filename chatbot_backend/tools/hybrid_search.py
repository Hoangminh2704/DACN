"""
Hybrid search tool - Combines vector store (static data) with realtime DB (dynamic data)
"""
from langchain.tools import tool
from typing import Optional, List, Dict, Any
import json

from services.vector_service import vector_service
from services.realtime_service import realtime_service


@tool
def hybrid_product_search(query: str, merchant_id: str) -> str:
    """
    Tìm kiếm sản phẩm với HYBRID approach:
    1. Dùng vector store để tìm sản phẩm liên quan (semantic search trên static data)
    2. Query DB để lấy dynamic data (giá, stock, variants) REALTIME
    3. Combine cả hai trong response
    
    Use this tool when user asks about products, especially when asking about:
    - Price, discount, promotion
    - Stock availability
    - Product variants (size, color)
    
    Args:
        query: User's search query
        merchant_id: Merchant ID to scope the search
    
    Returns:
        JSON string containing products with both static and dynamic data
    """
    try:
        print(f"🔍 Hybrid search: '{query}' for merchant {merchant_id}")
        
        # Step 1: Vector search để tìm products liên quan (based on STATIC data)
        vector_results = vector_service.similarity_search_by_store(
            query=query,
            store_id=merchant_id,
            k=3  # Giảm từ 5 xuống 3 để giảm tokens
        )
        
        if not vector_results:
            return json.dumps({
                "found": False,
                "message": "Không tìm thấy sản phẩm phù hợp.",
                "products": []
            }, ensure_ascii=False)
        
        # Step 2: Lấy dynamic data từ DB cho mỗi product
        products = []
        for doc in vector_results:
            metadata = doc.metadata
            product_id = metadata.get("source_id")
            
            if not product_id:
                continue
            
            # Get REALTIME data from DB
            dynamic_data = realtime_service.get_product_dynamic_data(
                merchant_id=merchant_id,
                product_id=product_id
            )
            
            if not dynamic_data:
                continue
            
            # Combine static (from vector) and dynamic (from DB)
            # Truncate description to reduce token usage
            description = doc.page_content[:200] + "..." if len(doc.page_content) > 200 else doc.page_content
            
            product = {
                "id": product_id,
                "name": dynamic_data.get("productName", metadata.get("product_name", "")),
                "category": metadata.get("category", ""),
                "description": description,  # Truncated to max 200 chars
                # DYNAMIC data (REALTIME from DB):
                "price": dynamic_data.get("price"),
                "oldPrice": dynamic_data.get("oldPrice"),
                "discount": dynamic_data.get("discount"),
                "quantity": dynamic_data.get("quantity"),
                "stockStatus": dynamic_data.get("stockStatus"),
                # NOTE: imageUrl removed to reduce token usage (base64 images are huge!)
                # variants truncated to first 3 to reduce size
                "variants": dynamic_data.get("variants", [])[:3] if dynamic_data.get("variants") else [],
                "updatedAt": dynamic_data.get("updatedAt")
            }
            products.append(product)
        
        return json.dumps({
            "found": True,
            "count": len(products),
            "products": products
        }, ensure_ascii=False)
        
    except Exception as e:
        print(f"❌ Hybrid search error: {e}")
        return json.dumps({
            "found": False,
            "error": str(e),
            "products": []
        }, ensure_ascii=False)


@tool
def get_product_price_and_stock(product_id: str, merchant_id: str) -> str:
    """
    Lấy giá và tồn kho REALTIME của một sản phẩm cụ thể.
    PHẢI dùng tool này khi user hỏi về giá hoặc còn hàng không.
    KHÔNG được dùng dữ liệu từ vector store cho giá/stock.
    
    Args:
        product_id: Product ID
        merchant_id: Merchant ID
    
    Returns:
        JSON string with realtime price, stock, discount info
    """
    try:
        print(f"💰 Getting realtime price/stock for product {product_id}")
        
        dynamic_data = realtime_service.get_product_dynamic_data(
            merchant_id=merchant_id,
            product_id=product_id
        )
        
        if not dynamic_data:
            return json.dumps({
                "found": False,
                "message": "Không tìm thấy sản phẩm."
            }, ensure_ascii=False)
        
        return json.dumps({
            "found": True,
            "product": {
                "id": dynamic_data["id"],
                "name": dynamic_data["productName"],
                "price": dynamic_data["price"],
                "oldPrice": dynamic_data.get("oldPrice"),
                "discount": dynamic_data.get("discount"),
                "quantity": dynamic_data["quantity"],
                "stockStatus": dynamic_data["stockStatus"],
                "variants": dynamic_data.get("variants", []),
                "updatedAt": dynamic_data.get("updatedAt")
            }
        }, ensure_ascii=False)
        
    except Exception as e:
        print(f"❌ Error getting price/stock: {e}")
        return json.dumps({
            "found": False,
            "error": str(e)
        }, ensure_ascii=False)


@tool
def search_policy(query: str, merchant_id: str) -> str:
    """
    Tìm kiếm thông tin chính sách (return, warranty, shipping, payment, etc.)
    Data này là STATIC nên dùng vector store là đủ.
    
    Args:
        query: User's policy question
        merchant_id: Merchant ID
    
    Returns:
        JSON string with policy information
    """
    try:
        print(f"📋 Policy search: '{query}' for merchant {merchant_id}")
        
        results = vector_service.search_policies_by_store(
            query=query,
            store_id=merchant_id,
            k=3
        )
        
        if not results:
            return json.dumps({
                "found": False,
                "message": "Không tìm thấy thông tin chính sách liên quan."
            }, ensure_ascii=False)
        
        policies = []
        for doc in results:
            metadata = doc.metadata
            policies.append({
                "policy_type": metadata.get("policy_type", ""),
                "title": metadata.get("title", ""),
                "content": doc.page_content,
                "source_id": metadata.get("source_id", "")
            })
        
        return json.dumps({
            "found": True,
            "count": len(policies),
            "policies": policies
        }, ensure_ascii=False)
        
    except Exception as e:
        print(f"❌ Policy search error: {e}")
        return json.dumps({
            "found": False,
            "error": str(e)
        }, ensure_ascii=False)


# Export tools
hybrid_tools = [
    hybrid_product_search,
    get_product_price_and_stock,
    search_policy
]
