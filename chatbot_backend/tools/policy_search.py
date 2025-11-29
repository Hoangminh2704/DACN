from langchain.tools.retriever import create_retriever_tool
from typing import Optional
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from services.vector_service import vector_service

policy_retriever = vector_service.get_policy_retriever()

policy_search_tool: Optional = None
if policy_retriever:
    policy_search_tool = create_retriever_tool(
        policy_retriever,
        "policy_search",
        "Dùng công cụ này để tìm kiếm CHÍNH SÁCH ĐỔI TRẢ HÀNG HÓA."
    )
    print("✓ Policy search tool đã được kích hoạt")
else:
    print("⚠ Policy search tool không khả dụng")
