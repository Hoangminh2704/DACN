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
    "general": "__end__",
}

# Few-shot examples injected into the prompt to reduce ambiguity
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
  User: "cảm ơn, tạm biệt"                  → intent: general
  User: "bạn là ai?"                         → intent: general
"""


def _classify_intent(state: AgentState) -> str:
    """
    Send the latest user message + few-shot examples to the LLM
    and parse the `intent:` label from the response.
    """
    last_message = state["messages"][-1].content

    classification_prompt = f"""You are an intent classifier for an e-commerce chatbot.
Given the user's message below, classify its intent into ONE of:
  - support  : the user asks about shop policies, return/warranty/shipping/payment rules, or needs help with an existing order
  - sales    : the user browses or inquires about products, prices, stock, discounts, or wants to place an order
  - general  : greeting, goodbye, off-topic, or anything not covered by support or sales

{_EXAMPLES}

User message: "{last_message}"

Respond with ONLY one line: intent: <word>"""

    response = _router_llm.invoke(classification_prompt)
    raw = response.content.strip().lower()

    # Parse "intent: <word>"
    for word in ("support", "sales", "general"):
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
    general → __end__  (answer is written directly)
    """
    intent = _classify_intent(state)
    route  = _INTENT_MAP.get(intent, "__end__")

    # If intent is general, answer immediately without handing off
    if intent == "general":
        general_answer = (
            "Xin chào! Mình là trợ lý của ShopSphere. "
            "Mình có thể hỗ trợ bạn về sản phẩm, giá cả, tồn kho "
            "và các chính sách của shop. Bạn cần giúp gì ạ?"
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
