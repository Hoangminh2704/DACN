"""Analytics node for SQL-only store stats."""
from langchain_core.messages import AIMessage

from multi_agent.state import AgentState
from tools.store_analytics import store_analytics_tool


def _infer_query_type(message: str) -> str:
    """Infer analytics query type from the user message (simple heuristic)."""
    normalized = message.strip().lower()

    if any(key in normalized for key in ("bao nhiêu sản phẩm", "tổng cộng", "tổng số")):
        return "total_products"
    if any(key in normalized for key in ("giá cao nhất", "cao nhất", "đắt nhất")):
        return "highest_price"
    if any(key in normalized for key in ("giá thấp nhất", "rẻ nhất", "thấp nhất")):
        return "lowest_price"
    if any(key in normalized for key in ("còn hàng", "tồn kho", "in stock")):
        return "in_stock_count"

    return "total_products"


def analytics_node(state: AgentState) -> AgentState:
    store_id = state.get("store_id") or ""
    last_message = state["messages"][-1].content if state.get("messages") else ""

    query_type = _infer_query_type(last_message)
    answer = store_analytics_tool.invoke({
        "store_id": store_id, 
        "query_type": query_type
    })
    return {
        "messages": [AIMessage(content=answer)],
        "answer": answer,
        "next_agent": "__end__",
    }
