"""
AgentState — Shared state for the multi-agent LangGraph workflow.

Holds conversation history, tenant context, and routing decisions.
"""
from typing import Annotated, Literal
from typing_extensions import TypedDict

from langgraph.graph import add_messages
from langchain_core.messages import BaseMessage


class AgentState(TypedDict, total=False):
    """
    TypedDict state shared across all nodes in the multi-agent graph.

    Fields
    ------
    messages : Annotated[list[BaseMessage], add_messages]
        Full conversation history. `add_messages` merges new messages
        (from node outputs) into the existing list rather than replacing it.

    store_id : str
        Store name for human-friendly replies (e.g. greeting, identity).
        Tenant identifier. All tool calls MUST filter by this value to
        enforce data isolation between merchants.

    next_agent : str | None
        Routing decision written by the router node.
        - "Support_Agent"  → conditional edge → support_node
        - "Sales_Agent"    → conditional edge → sales_node
        - "__end__"        → stop and return final answer
        - None             → still in routing phase

    intent : str | None
        Raw LLM classification label (e.g. "support", "sales", "general").
        Useful for debugging and logging.

    answer : str | None
        Final synthesized answer written by the terminal node.

    products : list[dict] | None
        Optional product payloads returned by the sales node for UI rendering.
    """

    messages: Annotated[list[BaseMessage], add_messages]

    store_id: str

    store_name: str | None

    next_agent: (
        Literal["Support_Agent", "Sales_Agent", "Policy_Agent", "Analytics_Agent"]
        | Literal["__end__"]
        | None
    )

    intent: str | None

    answer: str | None

    products: list[dict] | None
