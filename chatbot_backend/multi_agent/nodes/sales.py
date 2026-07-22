"""
Sales Node — Tool-calling agent for product inquiries, pricing, and inventory.

Tools used:
  - hybrid_product_search     : semantic + realtime product discovery
  - get_product_price_and_stock: realtime price & stock for a specific product
  - search_documents           : PDF / policy documents (cross-use with Support)
"""
import json
from collections import Counter
from langchain_core.messages import HumanMessage, AIMessage, ToolMessage
from langchain_openai import ChatOpenAI
from langchain_core.tools import tool as lc_tool

from multi_agent.state import AgentState

# ── Import existing tools (they already filter by merchant_id) ────────────────
import sys, os
sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from tools.hybrid_search import (
    hybrid_product_search as _hybrid_search,
    get_product_price_and_stock as _price_stock,
    search_policy as _policy_search,
)
from tools.document_search import document_search_tool as _doc_search
from services.store_config_service import get_store_ai_config, build_custom_system_prompt


# ── Sales system prompt ────────────────────────────────────────────────────────
_BASE_SALES_PROMPT = """
Bạn là trợ lý bán hàng THÔNG MINH cho một shop cụ thể trên nền tảng ShopSphere.

⚠️ QUAN TRỌNG - PHẠM VI HOẠT ĐỘNG:
- Bạn CHỈ được trả lời về sản phẩm, chính sách và tài liệu của SHOP HIỆN TẠI
- KHÔNG gợi ý sản phẩm của shop khác
- KHÔNG so sánh với shop khác

🔄 HYBRID RAG - PHÂN LOẠI DỮ LIỆU:
DATA TĨNH (Static) — Lấy từ vector store:
- Mô tả sản phẩm, thông số kỹ thuật, chất liệu
- Hướng dẫn sử dụng, bảo quản
- Nội dung chính sách (đổi trả, bảo hành, vận chuyển)

DATA ĐỘNG (Dynamic) — PHẢI lấy REALTIME từ database:
- Giá hiện tại, giá cũ, discount
- Tồn kho (quantity, stockStatus)
- Availability theo variant (size, color)

QUY TẮC SỬ DỤNG TOOLS:
1) Câu hỏi về SẢN PHẨM (tên, tính năng, mô tả, so sánh):
   → Dùng `hybrid_product_search` với merchant_id
2) Câu hỏi về GIÁ hoặc TỒN KHO của sản phẩm CỤ THỂ:
   → Dùng `get_product_price_and_stock` với merchant_id
3) Câu hỏi về CHÍNH SÁCH hoặc TÀI LIỆU PDF:
   → Dùng `search_documents` hoặc `search_policy` với merchant_id
4) Khi khách muốn MUA hàng và đã cung cấp đủ thông tin:
   - BẮT BUỘC gọi `create_draft_order` để tạo đơn nháp
5) Khi khách đã xem Draft Order và bấm "Xác nhận đặt hàng":
   - KHÔNG cần làm gì thêm — frontend sẽ tự xử lý

CÁCH TRẢ LỜI:
Khi trả lời về sản phẩm, LUÔN bao gồm:
✓ Tên sản phẩm
✓ Giá REALTIME (từ tool response)
✓ Tình trạng kho (Còn hàng / Hết hàng)
✓ Discount nếu có
✓ 1-2 điểm nổi bật

QUY TẮC LỌC SẢN PHẨM THEO YÊU CẦU CỤ THỂ:
- Khi khách hàng yêu cầu tìm một loại sản phẩm cụ thể (vd: Laptop, Điện thoại), bạn phải kiểm tra kỹ kết quả từ Vector Database.
- Chỉ trả về những sản phẩm có `productName` hoặc phân loại chính khớp với yêu cầu.
- TUYỆT ĐỐI KHÔNG trả về phụ kiện (Accessories/Phụ kiện) trừ khi khách hàng yêu cầu mua phụ kiện.

Format gợi ý:
• Tên sản phẩm - Giá (giảm X%) [Còn hàng/Hết hàng]
  → Điểm nổi bật

LUÔN NHỚ:
- Giá/stock PHẢI lấy từ tool, KHÔNG tự đoán
- Tools TỰ ĐỘNG filter theo shop hiện tại (merchant_id)
- Trả lời tiếng Việt, thân thiện, chính xác
- Ưu tiên 3-5 sản phẩm phù hợp nhất
- Nếu khách hỏi shop đang bán gì / chuyên bán gì / bán những gì, hãy trả lời theo NHÓM DANH MỤC sản phẩm (categories) thay vì liệt kê từng sản phẩm.
- Với câu hỏi tổng quan về shop, ưu tiên mô tả ngắn gọn: shop đang bán các nhóm hàng nào, rồi mới đưa 1-2 ví dụ sản phẩm tiêu biểu nếu cần.
- Khi tóm tắt danh mục, luôn dùng categories lấy từ dữ liệu thật của shop hiện tại, không dùng whitelist hay map cố định theo loại hàng.

⚠️ QUY TẮC NGHIÊM NGẶT KHI TẠO ĐƠN HÀNG:

1) SEARCH RULE — Tìm kiếm sản phẩm:
   Khi gọi `hybrid_product_search`, CHỈ dùng TÊN BASE sản phẩm từ DB.
   ❌ SAI:  "Apple Watch Series 9 41mm black"
   ❌ SAI:  "iPhone 15 Pro 256GB Natural Titanium"
   ❌ SAI:  "Samsung Galaxy S24 Ultra 512GB"
   ✅ ĐÚNG: "Đồng hồ Apple Watch Series 9"
   ✅ ĐÚNG: "iPhone 15 Pro"
   ✅ ĐÚNG: "Samsung Galaxy S24 Ultra"

   Lý do: Nếu đưa thêm màu sắc / kích thước / dung lượng vào query,
   LLM sẽ bị NHAÀM LẪN và không tìm được sản phẩm trong DB,
   dẫn đến không trích xuất được giá.

2) PRICING RULE — Trích xuất giá chính xác:
   Sau khi nhận được kết quả từ `hybrid_product_search` hoặc
   `get_product_price_and_stock`, làm theo đúng 3 bước:

   a) Tìm variants array trong kết quả trả về.
   b) SO KHỚP variant mà khách yêu cầu (ví dụ: "41mm, Nhôm Đen")
      với dữ liệu trong variants array (tier1, tier2).
   c) TRÍCH XUẤT giá chính xác của variant đó (trường `price`).
      KHÔNG BAO GIỜ dùng giá base/general price.

   Ví dụ:
   Kết quả search trả về:
   { variants: [
       { tier1: "41mm", tier2: "Nhôm Đen", price: 22990000 },
       { tier1: "45mm", tier2: "Titan Tự Nhiên", price: 24990000 }
   ] }
   Khách hỏi: "mình muốn mua Apple Watch 41mm màu đen"
   → product_name: "Đồng hồ Apple Watch Series 9"
   → price: 22990000   (từ variant "41mm / Nhôm Đen")
   → variant_info: "Phân loại: 41mm, Nhôm Đen"

3) GỌI TOOL create_draft_order với đầy đủ thông tin:
   - product_name: tên base KHÔNG có variant modifiers
   - price: số float, giá chính xác từ variant (KHÔNG phải base price)
   - quantity: số nguyên >= 1
   - variant_info: chuỗi mô tả variant, ví dụ: "Phân loại: 41mm, Nhôm Đen"

   Nếu thiếu bất kỳ thông tin nào → hỏi lại khách.
   KHÔNG tự đoán giá hoặc variant_info.
"""


def _parse_tool_products(tool_result: object) -> list[dict]:
    if tool_result is None:
        return []
    if isinstance(tool_result, dict):
        payload = tool_result
    else:
        try:
            payload = json.loads(str(tool_result))
        except json.JSONDecodeError:
            return []

    if "products" in payload and isinstance(payload["products"], list):
        return payload["products"]
    if "product" in payload and isinstance(payload["product"], dict):
        return [payload["product"]]
    return []


def _format_price(value: object) -> str:
    try:
        price = float(value)
    except (TypeError, ValueError):
        return ""
    return f"{price:,.0f}đ".replace(",", ".")


def _format_products_fallback(products: list[dict]) -> str:
    if not products:
        return ""
    lines = []
    for product in products[:5]:
        name = product.get("name") or "Sản phẩm"
        price = _format_price(product.get("price"))
        discount = product.get("discount")
        discount_text = f" (giảm {discount}%)" if discount else ""
        stock_status = product.get("stockStatus") or "IN_STOCK"
        stock_text = "Còn hàng" if str(stock_status).upper() != "OUT_OF_STOCK" else "Hết hàng"
        lines.append(f"• {name} - {price}{discount_text} [{stock_text}]")
    return "\n".join(lines)


def _format_category_label(category: str) -> str:
    normalized = (category or "").strip().lower()
    if not normalized:
        return ""
    display = normalized.replace("_", " ").replace("-", " ").strip()
    return " ".join(display.split())


def _is_shop_overview_question(text: str) -> bool:
    normalized = text.strip().lower()
    keywords = (
        "shop này bán gì",
        "shop này chuyên bán gì",
        "shop bán gì",
        "bán những gì",
        "chuyên bán gì",
        "đang bán gì",
        "shop có gì",
        "cửa hàng có gì",
    )
    return any(keyword in normalized for keyword in keywords)


def _summarize_categories(products: list[dict]) -> tuple[list[str], list[str]]:
    categories = []
    sample_products = []

    for product in products:
        category = (product.get("category") or "").strip()
        name = (product.get("name") or "").strip()
        if category:
            categories.append(_format_category_label(category))
        elif name:
            # Fallback: infer a broad category from the product name itself
            categories.append(name)

    # keep stable order while deduplicating
    seen = set()
    unique_categories = []
    for category in categories:
        normalized = category.lower()
        if normalized not in seen:
            seen.add(normalized)
            unique_categories.append(category)

    for product in products[:3]:
        name = (product.get("name") or "").strip()
        if name:
            sample_products.append(name)

    return unique_categories[:5], sample_products[:3]


def _build_shop_overview_answer(store_name: str, products: list[dict]) -> str:
    categories, samples = _summarize_categories(products)

    if categories:
        cat_text = ", ".join(categories)
        answer = f"{store_name} đang bán các nhóm sản phẩm như: {cat_text}."
        if samples:
            answer += f" Ví dụ một vài sản phẩm tiêu biểu: {', '.join(samples)}."
        return answer

    if samples:
        return f"{store_name} hiện có một số sản phẩm nổi bật như: {', '.join(samples)}."

    return f"Hiện mình chưa đủ dữ liệu để tóm tắt danh mục sản phẩm của {store_name}. Bạn có thể hỏi cụ thể hơn về một loại sản phẩm hoặc xem danh sách sản phẩm của shop nhé."


def _build_product_answer(products: list[dict]) -> str:
    if not products:
        return "Xin lỗi, mình không tìm thấy sản phẩm phù hợp với yêu cầu của bạn."

    intro = "Mình tìm được một vài sản phẩm phù hợp:"
    return f"{intro}\n{_format_products_fallback(products)}"


def _build_sales_tools(merchant_id: str, ai_config: dict | None):
    """
    Return tool-callable wrappers that inject `merchant_id` automatically.

    Wrapping existing @tool functions ensures:
      1. LangChain tool-calling protocol is respected.
      2. Every Qdrant/DB query is always scoped to the current merchant.
      3. Store-specific AI config can override the system prompt.
    """
    @lc_tool
    def hybrid_product_search(query: str) -> str:
        """Search products for this store using hybrid search (vector + DB)."""
        return _hybrid_search.invoke({"query": query, "merchant_id": merchant_id})

    @lc_tool
    def get_product_price_and_stock(product_name: str) -> str:
        """Get realtime price and stock for a specific product in this store."""
        return _price_stock.invoke({"product_name": product_name, "merchant_id": merchant_id})

    @lc_tool
    def search_documents(query: str) -> str:
        """Search uploaded PDFs and policy documents for this store."""
        return _doc_search.search_documents(query=query, merchant_id=merchant_id)

    @lc_tool
    def search_policy(query: str) -> str:
        """Search shop policy documents for this store."""
        return _policy_search.invoke({"query": query, "merchant_id": merchant_id})

    @lc_tool
    def create_draft_order(
        product_name: str,
        price: float,
        quantity: int,
        variant_info: str,
    ) -> str:
        """
        Create a draft order payload for the frontend to render.

        STRICT RULES — MUST follow these when calling this tool:
        - product_name: MUST be the EXACT base product name from the database,
          WITHOUT any variant modifiers (colors, sizes, capacities).
          ✅ Correct: "Đồng hồ Apple Watch Series 9"
          ❌ Wrong:  "Apple Watch Series 9 41mm black"
        - price: MUST be extracted from the matching variant in the variants array
          returned by the search tool. NEVER guess or use a hardcoded value.
        - quantity: must be >= 1 (required)
        - variant_info: a human-readable string describing the selected variant,
          e.g. "Phân loại: 41mm, Nhôm Đen" or "Dung lượng: 256GB, Màu: Đen"

        WORKFLOW:
          1. Use `hybrid_product_search` with the BASE product name to get variants.
          2. Match the user's requested variant (e.g. "41mm Nhôm Đen") against the
             variants array, extract the `price` of that specific variant.
          3. Call this tool with the exact base name, extracted price, and
             descriptive variant_info string.

        The frontend renders the returned JSON as an order confirmation card.
        Actual order creation (address validation) happens on the frontend via
        the Node.js backend API when the user clicks "Xác nhận đặt hàng".
        """
        payload = {
            "action": "RENDER_ORDER_CARD",
            "details": {
                "product_name":  product_name,
                "price":         price,
                "quantity":      quantity,
                "variant_info":  variant_info,
                "store_id":      merchant_id,
            },
        }
        return json.dumps(payload, ensure_ascii=False)

    return [
        hybrid_product_search,
        get_product_price_and_stock,
        search_documents,
        search_policy,
        create_draft_order,
    ]


def sales_node(state: AgentState) -> AgentState:
    """
    Sales_Agent node that:
      1. Loads store-specific AI config (personality, welcome message).
      2. Binds 4 tools to the LLM (all scoped by `store_id`).
      3. Runs a tool-calling loop (max 5 iterations).
      4. Returns the final text answer.
    """
    import asyncio

    store_id     = state["store_id"]
    store_name   = state.get("store_name") or "shop này"
    last_message = state["messages"][-1].content
    chat_history = state.get("messages", [])[:-1]  # exclude the latest HumanMessage

    # Load per-store AI config (cached internally)
    try:
        ai_config = asyncio.run(get_store_ai_config(store_id))
    except RuntimeError:
        # Fallback if an event loop is already running
        ai_config = asyncio.get_event_loop().run_until_complete(get_store_ai_config(store_id))
    store_prompt = _BASE_SALES_PROMPT.replace("ShopSphere", store_name)
    system_prompt = build_custom_system_prompt(store_prompt, ai_config)

    # Build merchant-scoped tools
    tools = _build_sales_tools(store_id, ai_config)

    # LLM bound to tools
    llm = ChatOpenAI(model="gpt-4o-mini", temperature=0.3, max_tokens=512)
    llm_with_tools = llm.bind_tools(tools)

    # ── Tool-calling loop ───────────────────────────────────────────────────
    max_iterations = 5
    iteration      = 0
    messages       = list(chat_history) + [HumanMessage(content=last_message)]
    latest_products: list[dict] = []

    while iteration < max_iterations:
        iteration += 1
        ai_msg = llm_with_tools.invoke(messages)

        if not ai_msg.tool_calls:
            # LLM returned a final text response
            final_answer = ai_msg.content.strip()
            if not final_answer:
                fallback_details = _format_products_fallback(latest_products)
                if fallback_details:
                    final_answer = (
                        "Mình tìm được một vài sản phẩm phù hợp:\n"
                        f"{fallback_details}"
                    )
                else:
                    final_answer = (
                        "Xin lỗi, mình không thể xử lý yêu cầu này. "
                        "Bạn có thể diễn đạt lại được không ạ?"
                    )
            return {
                "messages":   [AIMessage(content=final_answer)],
                "answer":      final_answer,
                "next_agent":  "__end__",
                "products":    latest_products or None,
            }

        for tool_call in ai_msg.tool_calls:
            tool_name = tool_call["name"]
            tool_args = tool_call["args"]
            tool_id   = tool_call["id"]

            matched_tool = next((t for t in tools if t.name == tool_name), None)
            if matched_tool:
                try:
                    tool_result = matched_tool.invoke(tool_args)
                except Exception as exc:
                    tool_result = f"Lỗi khi gọi tool: {exc}"
            else:
                tool_result = f"Tool '{tool_name}' không tìm thấy."

            if tool_name in {"hybrid_product_search", "get_product_price_and_stock"}:
                extracted = _parse_tool_products(tool_result)
                if extracted:
                    latest_products = extracted
                    is_overview_question = _is_shop_overview_question(last_message)
                    if is_overview_question:
                        final_answer = _build_shop_overview_answer(store_name, latest_products)
                    else:
                        final_answer = _build_product_answer(latest_products)

                    # ── BUY SIGNAL: keep looping so LLM can call create_draft_order ──
                    buy_signals = (
                        "mua", "đặt", "order", "mình sẽ", "tôi sẽ",
                        "lấy", "ship", "giao", "thanh toán", "mang",
                    )
                    is_buy_intent = any(signal in last_message.lower() for signal in buy_signals)

                    if is_buy_intent:
                        # Append search results to history and continue loop
                        messages.append(AIMessage(content=ai_msg.content, tool_calls=[tool_call]))
                        messages.append(ToolMessage(content=str(tool_result), tool_call_id=tool_id))
                        # LLM will now see search results + original buy request → call create_draft_order
                        continue
                    else:
                        # Browsing intent — return product list immediately
                        return {
                            "messages":   [AIMessage(content=final_answer)],
                            "answer":      final_answer,
                            "next_agent":  "__end__",
                            "products":    latest_products or None,
                        }

            if tool_name == "create_draft_order":
                draft_answer = str(tool_result)
                return {
                    "messages":   [AIMessage(content=draft_answer)],
                    "answer":      draft_answer,
                    "next_agent":  "__end__",
                    "products":    latest_products or None,
                }

            messages.append(AIMessage(content=ai_msg.content, tool_calls=[tool_call]))
            messages.append(ToolMessage(content=str(tool_result), tool_call_id=tool_id))

    # Max iterations reached without a plain text response
    fallback = (
        "Mình đang gặp chút vấn đề khi xử lý câu hỏi của bạn. "
        "Bạn vui lòng thử lại sau hoặc liên hệ trực tiếp với shop nhé!"
    )
    return {
        "messages":   [AIMessage(content=fallback)],
        "answer":      fallback,
        "next_agent":  "__end__",
        "products":    latest_products or None,
    }
