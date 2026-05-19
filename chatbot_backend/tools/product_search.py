from langchain_core.tools import tool
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from services.product_service import product_service

@tool
def product_search_tool(query: str) -> str:
    """Tìm kiếm sản phẩm theo truy vấn."""
    store_id = getattr(product_search_tool, '_store_id', None)
    
    result = product_service.search_products(
        query=query,
        store_id=store_id,
        limit=8
    )
    
    products = result.get("products", [])
    
    if not products:
        return "Không tìm thấy sản phẩm phù hợp."
    
    response = f"Tìm thấy {result['total']} sản phẩm:\n\n"
    
    for i, p in enumerate(products[:5], 1):
        response += f"{i}. {p['name']}\n"
        response += f"   - Giá: {p['price']:,.0f} VND\n"
        if p.get('category'):
            response += f"   - Danh mục: {p['category']}\n"
        response += f"   - Điểm liên quan: {p['relevance_score']}\n\n"
    
    return response
