"""LangGraph StateGraph wiring for router + agents."""
from langgraph.graph import StateGraph, END
from langgraph.checkpoint.memory import MemorySaver

from multi_agent.state import AgentState
from multi_agent.nodes   import router_node, support_node, sales_node, policy_node, analytics_node


def _route(state: AgentState) -> str:
    """
    Conditional edge function used by LangGraph.

    Called after every node that writes `state["next_agent"]`.
    LangGraph compares the returned string against registered edges
    and dispatches accordingly.
    """
    return state.get("next_agent", "__end__")


_builder = StateGraph(AgentState)

_builder.add_node("router",  router_node)
_builder.add_node("support",  support_node)
_builder.add_node("sales",    sales_node)
_builder.add_node("policy",   policy_node)
_builder.add_node("analytics", analytics_node)

_builder.set_entry_point("router")

_builder.add_conditional_edges(
    source="router",
    path=_route,
    path_map={
        "Support_Agent": "support",
        "Sales_Agent":   "sales",
        "Policy_Agent":  "policy",
        "Analytics_Agent": "analytics",
        "__end__":        END,
    },
)

_builder.add_conditional_edges(
    source="support",
    path=_route,
    path_map={"__end__": END},
)

_builder.add_conditional_edges(
    source="sales",
    path=_route,
    path_map={"__end__": END},
)

_builder.add_conditional_edges(
    source="policy",
    path=_route,
    path_map={"__end__": END},
)

_builder.add_conditional_edges(
    source="analytics",
    path=_route,
    path_map={"__end__": END},
)

_memory = MemorySaver()
shop_graph = _builder.compile(checkpointer=_memory)

print("✅ ShopSphere Multi-Agent Graph compiled successfully.")
