from langchain.tools.retriever import create_retriever_tool
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from services.vector_service import vector_service

product_search_tool = create_retriever_tool(
    vector_service.get_product_retriever(),
    "product_search",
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
    
    Luôn xác định LOẠI SẢN PHẨM CHÍNH trước khi search!
    """
)
