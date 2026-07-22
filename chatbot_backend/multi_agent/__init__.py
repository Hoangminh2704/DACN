"""
Multi-Agent System — LangGraph-based supervisor + agent workflow.

Public API
----------
shop_graph : Compiled LangGraph
    Invoke with::

        result = shop_graph.invoke({
            "messages":  [HumanMessage(content="...")],
            "store_id":  "merchant-uuid",
        })

        answer = result.get("answer", "")
"""
from multi_agent.graph  import shop_graph
from multi_agent.state  import AgentState
from multi_agent.nodes  import router_node, support_node, sales_node

__all__ = ["shop_graph", "AgentState", "router_node", "support_node", "sales_node"]
