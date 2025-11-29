from langchain.tools.retriever import create_retriever_tool
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from services.vector_service import vector_service

product_search_tool = create_retriever_tool(
    vector_service.get_product_retriever(),
    "product_search",
    "Dùng công cụ này để tìm kiếm thông tin chi tiết về sản phẩm (mô tả, giá cả, thương hiệu)."
)
