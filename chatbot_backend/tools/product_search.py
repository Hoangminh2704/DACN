from langchain_core.tools import tool
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from services.product_service import product_service

@tool
def product_search_tool(query: str) -> str:
    """
    Dùng công cụ này để tìm kiếm SẢN PHẨM CHÍNH (laptop, điện thoại, camera, tai nghe...).
    
    QUAN TRỌNG: Query phải BẮT ĐẦU BẰNG LOẠI SẢN PHẨM.
    
    VÍ DỤ ĐÚNG:
    - "điện thoại pin trâu" → Tìm điện thoại có pin tốt
    - "laptop chơi game" → Tìm laptop gaming
    - "camera chụp hình đẹp" → Tìm camera tốt
    
    VÍ DỤ SAI (TRÁNH):
    - "pin trâu" → Sẽ tìm pin sạc dự phòng (SAI, nếu user hỏi về điện thoại)
    - "chơi game" → Sẽ tìm phụ kiện gaming (SAI, nếu user hỏi về laptop)
    
    Args:
        query: Câu hỏi tìm kiếm sản phẩm
    
    Returns:
        Danh sách sản phẩm phù hợp
    """
    # Get store_id from context (will be injected by agent)
    store_id = getattr(product_search_tool, '_store_id', None)
    
    result = product_service.search_products(
        query=query,
        store_id=store_id,
        limit=8
    )
    
    products = result.get("products", [])
    
    if not products:
        return "Không tìm thấy sản phẩm phù hợp."
    
    # Format response
    response = f"Tìm thấy {result['total']} sản phẩm:\n\n"
    
    for i, p in enumerate(products[:5], 1):  # Top 5
        response += f"{i}. {p['name']}\n"
        response += f"   - Giá: {p['price']:,.0f} VND\n"
        if p.get('category'):
            response += f"   - Danh mục: {p['category']}\n"
        response += f"   - Điểm liên quan: {p['relevance_score']}\n\n"
    
    return response
