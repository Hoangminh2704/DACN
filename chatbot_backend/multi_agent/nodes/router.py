"""
Router Node (Supervisor) — classifies user intent and routes to the correct agent.
"""
from langchain_core.messages import HumanMessage, AIMessage
from langchain_openai import ChatOpenAI

from multi_agent.state import AgentState

# Router uses a cheaper/faster model; no tools needed here.
_router_llm = ChatOpenAI(
    model="gpt-4o-mini",
    temperature=0.0,
    max_tokens=20,
)

# Intent → routing label mapping
_INTENT_MAP: dict[str, str] = {
    "support": "Support_Agent",
    "sales":   "Sales_Agent",
    "policy":  "Policy_Agent",
    "general": "__end__",
}

# Few-shot examples — include follow-up examples to teach contextual routing
_EXAMPLES = """
Examples:
  User: "chính sách đổi trả như thế nào?"  → intent: support
  User: "tôi muốn đổi size áo"             → intent: support
  User: "bảo hành có mất phí không?"         → intent: support
  User: "ship hàng ra HCM không?"            → intent: support
  User: "có iPhone 15 không, giá bao nhiêu?" → intent: sales
  User: "sản phẩm nào dưới 5 triệu?"        → intent: sales
  User: "mua 10 cái thì có giảm giá không?"  → intent: sales
  User: "còn hàng không?"                    → intent: sales
  # ── Follow-up / contextual examples (requires conversation history) ──
  Bot:  "iPhone 15 Pro Max có: 256GB/Đen, 512GB/Đen, 256GB/Tự nhiên"
  User: "tôi chọn loại 1"                   → intent: sales   (continuing order flow)
  Bot:  "iPhone 15 Pro Max 256GB Đen — 29.990.000đ [Còn hàng]"
  User: "mình lấy 2 cái"                   → intent: sales   (purchase intent)
  User: "cảm ơn, tạm biệt"                → intent: general
  User: "bạn là ai?"                         → intent: general
  # ── Policy-specific examples (detailed policy explanations) ──
  User: "cho tôi biết chi tiết về chính sách bảo hành" → intent: policy
  User: "quy trình đổi trả sản phẩm như thế nào?"        → intent: policy
  User: "điều kiện để được hoàn tiền là gì?"              → intent: policy
  User: "chính sách vận chuyển có ưu đãi gì không?"       → intent: policy
  User: "thời gian bảo hành của sản phẩm là bao lâu?"      → intent: policy
  User: "tôi cần làm gì để đổi sang sản phẩm khác?"       → intent: policy
"""


def _format_conversation_history(messages: list) -> str:
    """
    Return a readable string of the recent conversation.
    Only includes HumanMessage and AIMessage (skips ToolMessage, SystemMessage).
    Limits to the last 6 turns to keep the prompt short.
    """
    lines = []
    shown = 0
    for msg in reversed(messages[:-1]):  # skip the current (last) message
        if isinstance(msg, (HumanMessage, AIMessage)):
            role = "User" if isinstance(msg, HumanMessage) else "Bot"
            # Truncate long contents
            content = msg.content
            if len(content) > 300:
                content = content[:300] + "..."
            lines.append(f"{role}: {content}")
            shown += 1
            if shown >= 6:
                break
    if lines:
        lines.reverse()
        return "Conversation history (most recent last):\n" + "\n".join(lines) + "\n"
    return ""


def _classify_intent(state: AgentState) -> str:
    """
    Send the latest user message + conversation history + few-shot examples to the LLM
    and parse the `intent:` label from the response.
    """
    all_messages = state["messages"]
    last_message = all_messages[-1].content
    history_ctx  = _format_conversation_history(all_messages)
    normalized_last = last_message.strip().lower()

    # Hard rule: questions asking what the shop sells should go to Sales.
    if any(
        phrase in normalized_last
        for phrase in (
            "shop này chuyên bán gì",
            "shop này bán gì",
            "shop bán gì",
            "bán những gì",
            "chuyên bán gì",
            "đang bán gì",
        )
    ):
        return "sales"

    classification_prompt = f"""You are an intent classifier for an e-commerce chatbot.
Given the conversation context and the latest user message below, classify the user's
intent into ONE of:
  - support  : the user asks about shop policies, return/warranty/shipping/payment rules, or needs help with an existing order
  - sales    : the user browses or inquires about products, prices, stock, discounts, or wants to place / confirm an order — INCLUDING follow-up replies in an ongoing sales conversation (e.g. "tôi chọn loại 1", "lấy 2 cái", "thêm size M")
  - general  : greeting, goodbye, off-topic, or anything not covered by support or sales

{history_ctx}
{_EXAMPLES}

Latest user message: "{last_message}"

Respond with ONLY one line: intent: <word>"""

    response = _router_llm.invoke(classification_prompt)
    raw = response.content.strip().lower()

    # Parse "intent: <word>"
    for word in ("support", "sales", "policy", "general"):
        if word in raw:
            return word
    return "general"


def router_node(state: AgentState) -> AgentState:
    """
    Supervisor node that:
      1. Classifies the latest user message.
      2. Writes `intent` and `next_agent` into state.
      3. Returns updated state (graph will follow conditional edge).

    Routing rules
    -------------
    support → Support_Agent
    sales   → Sales_Agent
    policy  → Policy_Agent
    general → __end__  (answer is written directly)
    """
    intent = _classify_intent(state)
    route  = _INTENT_MAP.get(intent, "__end__")

    # If intent is general, answer immediately without handing off
    if intent == "general":
        store_name = state.get("store_name") or "shop này"
        general_answer = (
            f"Xin chào! Mình là trợ lý của {store_name}. "
            f"Mình có thể hỗ trợ bạn về sản phẩm, giá cả, tồn kho "
            f"và các chính sách của {store_name}. Bạn cần giúp gì ạ?"
        )
        return {
            "intent":     intent,
            "next_agent": "__end__",
            "answer":     general_answer,
        }

    return {
        "intent":     intent,
        "next_agent": route,
    }
