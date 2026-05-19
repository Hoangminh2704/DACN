"""
LangGraph StateGraph — wires the supervisor + agents together.

Graph topology
───────────────

    ┌─────────────────────────────────────────────────────────┐
    │                      START                               │
    └─────────────────────────┬───────────────────────────────┘
                              │  (first message added to state)
                              ▼
              ┌──────────────────────────────┐
              │       router_node            │  ← Supervisor
              │  (classifies intent, writes  │
              │   next_agent / answer)       │
              └──────────┬───────────────────┘
                         │
           ┌─────────────┴──────────────┐
           │  next_agent ==              │
           ├─────────────────────────────┤
           │ "Support_Agent" ────────────┼───────► support_node
           │ "Sales_Agent"   ────────────┼───────► sales_node   (Qdrant / hybrid search)
           │ "Policy_Agent"  ────────────┼───────► policy_node
           │ "Analytics_Agent" ──────────┼───────► analytics_node (SQL stats)
           │ "__end__"       ────────────┼───────► [terminal]
           └─────────────────────────────┘

All agent nodes write `next_agent = "__end__"`,
so they route back through the conditional edges and terminate.
"""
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


# ── Build graph ─────────────────────────────────────────────────────────────────
_builder = StateGraph(AgentState)

# Register nodes
_builder.add_node("router",  router_node)
_builder.add_node("support",  support_node)
_builder.add_node("sales",    sales_node)
_builder.add_node("policy",   policy_node)
_builder.add_node("analytics", analytics_node)

# Entry point
_builder.set_entry_point("router")

# Conditional edges from router (→ Support, Sales/Qdrant, Analytics, or END)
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

# Conditional edges from agent nodes (→ END only)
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

# Compile with MemorySaver checkpointer for conversation persistence
_memory = MemorySaver()
shop_graph = _builder.compile(checkpointer=_memory)

print("✅ ShopSphere Multi-Agent Graph compiled successfully.")
