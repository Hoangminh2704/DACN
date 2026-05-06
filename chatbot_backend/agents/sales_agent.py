from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.tools import tool
from langchain_core.output_parsers import StrOutputParser
from langchain_core.messages import HumanMessage, AIMessage, ToolMessage, BaseMessage
import asyncio
from typing import Optional, Dict, Any, List
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from config.settings import settings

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


def create_sales_agent_for_store(store_id: Optional[str] = None, ai_config: Optional[Dict[str, Any]] = None):
    """
    Tạo agent cho 1 shop cụ thể với HYBRID RAG approach
    """
    if not store_id:
        print("⚠️  WARNING: No store_id provided. Agent may access all merchants data!")
        store_id = "default"
    else:
        print(f"🏪 Agent configured for merchant: {store_id}")

    # Build custom system prompt from ai_config
    from services.store_config_service import build_custom_system_prompt
    custom_prompt = build_custom_system_prompt(system_prompt, ai_config or {})

    if ai_config:
        print(f"🎭 Using custom AI config: persona='{ai_config.get('persona', '')[:50]}...'")

    # Create dynamic prompt
    prompt = ChatPromptTemplate.from_messages([
        ("system", custom_prompt),
        MessagesPlaceholder(variable_name="chat_history", optional=True),
        ("human", "{input}"),
    ])

    # Create tools for this store
    @tool
    def hybrid_product_search(query: str) -> str:
        """Search products for this specific store using hybrid search (vector + DB)."""
        from tools.hybrid_search import hybrid_product_search as _hybrid_search
        return _hybrid_search(query=query, merchant_id=store_id)

    @tool
    def get_product_price_and_stock(product_name: str) -> str:
        """Get real-time price and stock for products in this store."""
        from tools.hybrid_search import get_product_price_and_stock as _price_check
        return _price_check(product_name=product_name, merchant_id=store_id)

    @tool
    def search_documents(query: str) -> str:
        """Search policies and uploaded PDF documents for this store."""
        from tools.document_search import document_search_tool
        return document_search_tool.search_documents(query=query, merchant_id=store_id)

    tools = [hybrid_product_search, get_product_price_and_stock, search_documents]

    # Bind tools to LLM
    llm_with_tools = llm.bind_tools(tools)

    def _normalize_history(chat_history: Optional[List[Any]]) -> List[BaseMessage]:
        if not chat_history:
            return []

        normalized: List[BaseMessage] = []
        for msg in chat_history:
            if isinstance(msg, BaseMessage):
                normalized.append(msg)
                continue

            if isinstance(msg, dict):
                role = msg.get("role")
                content = msg.get("content", "")
                if role == "user":
                    normalized.append(HumanMessage(content=content))
                elif role == "assistant":
                    normalized.append(AIMessage(content=content))
        return normalized

    def run_agent(input_text: str, chat_history: Optional[List[Any]] = None) -> str:
        messages = _normalize_history(chat_history)
        messages.append(HumanMessage(content=input_text))

        # Run with tool calling
        max_iterations = 5
        iteration = 0

        while iteration < max_iterations:
            iteration += 1

            # Get LLM response with tools
            ai_msg = llm_with_tools.invoke(messages)

            # If no tool calls, return the response
            if not ai_msg.tool_calls:
                return ai_msg.content

            # Handle tool calls
            for tool_call in ai_msg.tool_calls:
                tool_name = tool_call["name"]
                tool_args = tool_call["args"]
                tool_id = tool_call["id"]

                # Find and call the tool
                result = "Tool not found"
                for t in tools:
                    if t.name == tool_name:
                        try:
                            result = t.invoke(tool_args)
                        except Exception as e:
                            result = f"Error: {str(e)}"
                        break

                messages.append(AIMessage(content=ai_msg.content, tool_calls=[tool_call]))
                messages.append(ToolMessage(content=str(result), tool_call_id=tool_id))

        # Return final response
        return ai_msg.content if ai_msg.content else "Xin lỗi, tôi không thể xử lý yêu cầu này."

    class SalesAgentRunner:
        def invoke(self, payload: Dict[str, Any]) -> Dict[str, str]:
            input_text = payload.get("input", "")
            chat_history = payload.get("chat_history", [])
            output = run_agent(input_text, chat_history)
            return {"output": output}

        async def ainvoke(self, payload: Dict[str, Any]) -> Dict[str, str]:
            return await asyncio.to_thread(self.invoke, payload)

    return SalesAgentRunner()


# Default agent (backward compatibility)
sales_agent = create_sales_agent_for_store(store_id=None)

print("✓ Sales Agent đã sẵn sàng (Hybrid RAG - Multi-Store Support)")
