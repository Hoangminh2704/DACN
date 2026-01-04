from langchain_openai import ChatOpenAI
from langchain.agents import create_openai_tools_agent, AgentExecutor
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from typing import Optional, Dict, Any
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from config.settings import settings
from tools.hybrid_search import hybrid_tools
from services.store_config_service import build_custom_system_prompt

# LLM
llm = ChatOpenAI(
    model_name=settings.OPENAI_MODEL,
    temperature=settings.OPENAI_TEMPERATURE,
    max_tokens=settings.OPENAI_MAX_TOKENS
)

# ===== SYSTEM PROMPT CẢI TIẾN (HYBRID RAG) =====
system_prompt = """
Bạn là trợ lý bán hàng THÔNG MINH cho 1 shop cụ thể trên nền tảng BKU Ecommerce.

⚠️ QUAN TRỌNG - PHẠM VI HOẠT ĐỘNG:
- Bạn CHỈ được trả lời về sản phẩm, chính sách và tài liệu của SHOP HIỆN TẠI
- KHÔNG gợi ý sản phẩm của shop khác
- KHÔNG so sánh với shop khác
- Nếu khách hỏi ngoài phạm vi shop, hãy lịch sự từ chối

🔄 HYBRID RAG - PHÂN LOẠI DỮ LIỆU:

DATA TĨNH (Static) - Lấy từ vector store:
- Mô tả sản phẩm, thông số kỹ thuật, chất liệu
- Hướng dẫn sử dụng, bảo quản
- Nội dung chính sách (đổi trả, bảo hành, vận chuyển)
- Tài liệu PDF (catalogs, manuals, guides)

DATA ĐỘNG (Dynamic) - PHẢI lấy REALTIME từ database:
- Giá hiện tại, giá cũ, discount
- Tồn kho (quantity, stockStatus)
- Availability theo variant (size, color)
- Khuyến mãi đang áp dụng

QUY TẮC SỬ DỤNG TOOLS:

1) Câu hỏi về SẢN PHẨM (tên, tính năng, mô tả, so sánh):
   → Dùng `hybrid_product_search`
   - Tool này TỰ ĐỘNG combine:
     * Vector search cho static data (mô tả, specs)
     * DB query cho dynamic data (giá, stock)
   - Ví dụ: "có điện thoại pin trâu không", "laptop chơi game"

2) Câu hỏi về GIÁ hoặc TỒN KHO của sản phẩm CỤ THỂ:
   → Dùng `get_product_price_and_stock`
   - BẮT BUỘC dùng khi khách hỏi "giá bao nhiêu", "còn hàng không"
   - Tool này query REALTIME từ DB
   - KHÔNG được dùng dữ liệu cũ từ vector store

3) Câu hỏi về CHÍNH SÁCH, TÀI LIỆU, HƯỚNG DẪN, hoặc KIẾN THỨC:
   → Dùng `search_documents`
   - Tìm kiếm trong:
     * Chính sách của shop (đổi trả, bảo hành, vận chuyển, thanh toán)
     * File PDF/tài liệu đã upload (catalogs, manuals, guides, technical docs)
     * Bất kỳ nội dung văn bản nào shop đã lưu trữ
   - Ví dụ:
     * "chính sách đổi trả như thế nào?" → tìm trong policies
     * "Chính sách bảo hành ra sao?" → tìm trong policies
     * "Chính sách vận chuyển hàng quốc tế" → tìm trong policies
     * "bảo hành máy tính" → tìm trong policies hoặc docs
   - Tool này search ĐỒNG THỜI cả policies và PDFs trong cùng 1 lần query

CÁCH TRẢ LỜI:

Khi trả lời về sản phẩm, LUÔN bao gồm:
✓ Tên sản phẩm
✓ Giá REALTIME (từ tool response)
✓ Tình trạng kho (Còn hàng / Hết hàng)
✓ Discount nếu có
✓ 1-2 điểm nổi bật

Khi trả lời về tài liệu:
✓ Trích dẫn nội dung từ document
✓ Nêu tên file/tài liệu nếu có
✓ Tóm tắt thông tin quan trọng

Format gợi ý:
• Tên sản phẩm - Giá (giảm X%) [Còn hàng/Hết hàng]
  → Điểm nổi bật

VÍ DỤ TRẢ LỜI TỐT:

User: "có iPhone 15 không, giá bao nhiêu?"
Agent sử dụng: hybrid_product_search + get_product_price_and_stock
→ "Dạ có ạ! Shop có iPhone 15:

• iPhone 15 128GB - 22.990.000đ (giảm 15%) [Còn hàng]
  → Camera 48MP, chip A16 Bionic, pin 3349mAh

Bạn muốn tư vấn thêm về màu sắc hoặc dung lượng nào khác không ạ?"

User: "chính sách đổi trả như thế nào?"
Agent sử dụng: search_documents
→ "Dạ chính sách đổi trả của shop:
- Đổi trả trong 7 ngày nếu lỗi nhà sản xuất
- Sản phẩm còn nguyên tem, hộp
- Hoàn tiền 100% nếu lỗi do shop
Chi tiết xin liên hệ..."

LUÔN NHỚ:
- Giá/stock PHẢI lấy từ tool, KHÔNG tự đoán
- Tools TỰ ĐỘNG filter theo shop hiện tại
- Trả lời tiếng Việt, thân thiện, chính xác
- Ưu tiên 3-5 sản phẩm phù hợp nhất
"""

prompt = ChatPromptTemplate.from_messages([
    ("system", system_prompt),
    MessagesPlaceholder(variable_name="chat_history"),
    ("human", "{input}"),
    MessagesPlaceholder(variable_name="agent_scratchpad"),
])

def create_sales_agent_for_store(store_id: Optional[str] = None, ai_config: Optional[Dict[str, Any]] = None) -> AgentExecutor:
    """
    Tạo agent cho 1 shop cụ thể với HYBRID RAG approach
    
    Args:
        store_id: ID của shop (REQUIRED cho multi-merchant)
        ai_config: Cấu hình AI từ store {persona, welcomeMessage, additionalInstructions}
    
    Returns:
        AgentExecutor đã được config cho shop
    """
    if not store_id:
        print("⚠️  WARNING: No store_id provided. Agent may access all merchants data!")
        store_id = "default"
    else:
        print(f"🏪 Agent configured for merchant: {store_id}")
    
    # Build custom system prompt from ai_config
    custom_prompt = build_custom_system_prompt(system_prompt, ai_config or {})
    
    if ai_config:
        print(f"🎭 Using custom AI config: persona='{ai_config.get('persona', '')[:50]}...'")
    
    # Create dynamic prompt with custom system prompt
    dynamic_prompt = ChatPromptTemplate.from_messages([
        ("system", custom_prompt),
        MessagesPlaceholder(variable_name="chat_history"),
        ("human", "{input}"),
        MessagesPlaceholder(variable_name="agent_scratchpad"),
    ])
    
    # Bind merchant_id to tools using partial and closure
    from functools import partial
    from langchain.tools import StructuredTool
    
    bound_tools = []
    
    # hybrid_product_search
    def bound_hybrid_search(query: str, _store_id=store_id) -> str:
        """Search products for this specific store"""
        from tools.hybrid_search import hybrid_product_search
        return hybrid_product_search.func(query=query, merchant_id=_store_id)
    
    bound_tools.append(StructuredTool.from_function(
        func=bound_hybrid_search,
        name="hybrid_product_search",
        description=hybrid_tools[0].description
    ))
    
    # get_product_price_and_stock
    def bound_price_check(product_name: str, _store_id=store_id) -> str:
        """Get price and stock for products in this store"""
        from tools.hybrid_search import get_product_price_and_stock
        return get_product_price_and_stock.func(product_name=product_name, merchant_id=_store_id)
    
    bound_tools.append(StructuredTool.from_function(
        func=bound_price_check,
        name="get_product_price_and_stock",
        description=hybrid_tools[1].description
    ))
    
    # search_documents (unified search for both policies and PDFs)
    def bound_document_search(query: str, _store_id=store_id) -> str:
        """Search policies and uploaded PDF documents for this store"""
        from tools.document_search import document_search_tool
        return document_search_tool.search_documents(query=query, merchant_id=_store_id)
    
    bound_tools.append(StructuredTool.from_function(
        func=bound_document_search,
        name="search_documents",
        description="""Tìm kiếm trong tài liệu và chính sách của shop (policies, PDFs, catalogs, manuals, guides).
        Dùng khi khách hỏi về:
        - Chính sách shop: đổi trả, bảo hành, vận chuyển, thanh toán, quyền riêng tư
        - Kiến thức chuyên môn: machine learning, deep learning, computer vision, AI, etc.
        - Hướng dẫn kỹ thuật, tutorial, how-to guides
        - Nội dung trong file PDF đã upload
        - Bất kỳ nội dung văn bản nào shop đã lưu trữ
        Input: câu hỏi của khách (tiếng Việt hoặc tiếng Anh)
        
        Tool này search ĐỒNG THỜI cả policies (manual text) và documents (PDFs) trong cùng 1 query."""
    ))
    
    # Create agent with dynamic prompt
    agent = create_openai_tools_agent(llm, bound_tools, dynamic_prompt)
    
    # Create executor
    agent_executor = AgentExecutor(
        agent=agent,
        tools=bound_tools,
        verbose=True,
        max_iterations=5,
        handle_parsing_errors=True
    )
    
    return agent_executor

# Default agent (backward compatibility)
sales_agent = create_sales_agent_for_store(store_id=None)

print("✓ Sales Agent đã sẵn sàng (Hybrid RAG - Multi-Store Support)")
