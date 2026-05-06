from langchain_core.tools import tool
from typing import Optional
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from services.vector_service import vector_service

@tool
def policy_search_tool(query: str) -> str:
    """
    Dùng công cụ này để tìm kiếm CHÍNH SÁCH của shop (đổi trả hàng, bảo hành, vận chuyển, thanh toán...).
    
    Args:
        query: Câu hỏi về chính sách
    
    Returns:
        Thông tin chính sách của shop
    """
    # Get store_id from context (will be injected by agent)
    store_id = getattr(policy_search_tool, '_store_id', None)
    
    if not store_id:
        return "Không xác định được shop để tra cứu chính sách."
    
    results = vector_service.search_policies_by_store(
        query=query,
        store_id=store_id,
        k=3
    )
    
    if not results:
        return "Shop hiện chưa có chính sách liên quan. Vui lòng liên hệ trực tiếp với shop để biết thêm chi tiết."
    
    # Format response
    response = "Chính sách của shop:\n\n"
    
    for i, doc in enumerate(results, 1):
        metadata = doc.metadata
        response += f"{i}. {metadata.get('title', 'Chính sách')}\n"
        response += f"   Loại: {metadata.get('policyType', 'N/A')}\n\n"
        response += f"{doc.page_content[:500]}...\n\n"
        response += "-" * 50 + "\n\n"
    
    return response

print("✓ Policy search tool đã được kích hoạt")
