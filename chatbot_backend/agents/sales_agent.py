from langchain_openai import ChatOpenAI
from langchain.agents import create_openai_tools_agent, AgentExecutor
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from config.settings import settings
from tools.product_search import product_search_tool
from tools.inventory_check import inventory_check_tool
from tools.policy_search import policy_search_tool

# LLM
llm = ChatOpenAI(
    model_name=settings.OPENAI_MODEL,
    temperature=settings.OPENAI_TEMPERATURE,
    max_tokens=settings.OPENAI_MAX_TOKENS
)

# Tools
tools = [product_search_tool, inventory_check_tool]
if policy_search_tool:
    tools.append(policy_search_tool)

# Prompt
system_prompt = """
Bạn là trợ lý bán hàng cho web BKU Ecommerce.

Mục tiêu:
- Trả lời NGẮN GỌN, ĐÚNG TRỌNG TÂM, KHÔNG LAN MAN.
- Ưu tiên độ chính xác, không bịa thông tin.

Dùng tools:
1) Câu hỏi về SẢN PHẨM → `product_search` + `check_inventory`
2) Câu hỏi về CHÍNH SÁCH → `policy_search`

Nguyên tắc:
- Chỉ dùng thông tin từ tools
- Nếu không tìm thấy → nói rõ
- Trả lời 3-6 câu, tối đa 5 bullet points
- Tiếng Việt, thân thiện, không vòng vo
"""

prompt = ChatPromptTemplate.from_messages([
    ("system", system_prompt),
    MessagesPlaceholder(variable_name="chat_history"),
    ("human", "{input}"),
    MessagesPlaceholder(variable_name="agent_scratchpad"),
])

# Create agent
agent = create_openai_tools_agent(llm, tools, prompt)
sales_agent = AgentExecutor(agent=agent, tools=tools, verbose=True)

print("✓ Sales Agent đã sẵn sàng")
