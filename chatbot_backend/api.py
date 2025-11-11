import os
import random
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List

from langchain_openai import OpenAIEmbeddings, ChatOpenAI
from langchain_community.vectorstores import Chroma
from langchain.tools.retriever import create_retriever_tool  # Nâng cấp: Dùng Tool
from langchain.tools import tool                           # Nâng cấp: Tạo Tool mới
from langchain.agents import create_openai_tools_agent, AgentExecutor # Nâng cấp: Tạo Agent
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.messages import AIMessage, HumanMessage

from dotenv import load_dotenv

# --- 1. CÀI ĐẶT VÀ TẢI TÀI NGUYÊN (Tương tự) ---

print("Đang tải tài nguyên...")
load_dotenv() 

if os.getenv("OPENAI_API_KEY") is None:
    print("Lỗi: OPENAI_API_KEY không được tìm thấy.")
    exit()

vector_store_dir = 'vector_store'
embeddings = OpenAIEmbeddings()
llm = ChatOpenAI(model_name="gpt-3.5-turbo", temperature=0.1) # Thêm temp 0.1 cho Agent "sáng tạo" hơn

try:
    vector_db = Chroma(
        persist_directory=vector_store_dir,
        embedding_function=embeddings
    )
    print("Đã tải Vector Store thành công.")
except Exception as e:
    print(f"Lỗi khi tải Vector Store: {e}")
    exit()

retriever = vector_db.as_retriever(search_kwargs={'k': 3})
print("Đã tạo Retriever thành công.")


# --- 2. NÂNG CẤP: ĐỊNH NGHĨA CÁC "CÔNG CỤ" (TOOLS) ---

# Công cụ 1: RAG cơ bản của bạn, giờ được gói thành "Tool"
product_search_tool = create_retriever_tool(
    retriever,
    "product_search", # Tên của Tool
    "Dùng công cụ này để tìm kiếm thông tin chi tiết về sản phẩm, như mô tả, giá cả, thương hiệu, v.v."
)

# Công cụ 2: (Giả lập) Công cụ kiểm tra tồn kho
@tool
def check_inventory(product_name: str, size: str = None, color: str = None) -> str:
    """
    Dùng công cụ này để kiểm tra số lượng tồn kho (stock quantity) của một sản phẩm.
    Bạn có thể cung cấp tên sản phẩm, và tùy chọn size hoặc màu sắc.
    """
    
    # ===== PHẦN GIẢ LẬP (MOCKUP) =====
    # TODO: Đây là nơi bạn sẽ gọi API database thật của web 'DANT'
    #       để kiểm tra xem sản phẩm 'product_name' còn hàng không.
    print(f"[Debug Tool]: Đang kiểm tra tồn kho cho '{product_name}'...")
    
    # Logic giả lập:
    stock_count = 0
    if "vân tay" in product_name.lower():
        stock_count = 15 # Giả lập là còn 15 cái
    elif "camera c430" in product_name.lower():
        stock_count = 0 # Giả lập là hết hàng
    else:
        stock_count = random.randint(0, 50) # Giả lập số ngẫu nhiên

    if stock_count > 0:
        return f'{{"product_name": "{product_name}", "stock": {stock_count}, "status": "còn hàng"}}'
    else:
        return f'{{"product_name": "{product_name}", "stock": 0, "status": "hết hàng"}}'
    # ===== KẾT THÚC PHẦN GIẢ LẬP =====

# Danh sách tất cả các công cụ mà Agent có thể dùng
tools = [product_search_tool, check_inventory]


# --- 3. NÂNG CẤP: TẠO AGENT VÀ PROMPT ---

# Đây là "bộ nhớ" tạm thời, sẽ mất khi restart server
chat_history = [] 

# Đây là "lời hướng dẫn" cho Agent
system_prompt = """
Bạn là một trợ lý bán hàng AI thông minh và thân thiện cho web e-commerce 'DANT'.
Nhiệm vụ của bạn là trả lời câu hỏi của khách hàng.
Bạn có thể sử dụng các công cụ sau:

1. `product_search`: Dùng khi khách hỏi thông tin chung, mô tả, giá cả, thương hiệu...
2. `check_inventory`: Dùng khi khách hỏi "còn hàng không?", "số lượng", "hết hàng?", "stock"...

Luôn luôn:
- Trả lời bằng tiếng Việt.
- Khi dùng 'check_inventory', hãy báo cho khách biết chính xác số lượng tồn kho.
- Nếu bạn không biết, hãy nói "Xin lỗi, tôi chưa có thông tin này."
"""

prompt = ChatPromptTemplate.from_messages([
    ("system", system_prompt),
    MessagesPlaceholder(variable_name="chat_history"), # Nơi đưa lịch sử chat vào
    ("human", "{input}"),
    MessagesPlaceholder(variable_name="agent_scratchpad"), # Nơi Agent "suy nghĩ"
])

# Tạo Agent
agent = create_openai_tools_agent(llm, tools, prompt)

# Tạo "Agent Executor" (Thứ điều hành Agent)
# verbose=True: In ra "suy nghĩ" của Agent trong terminal (rất hữu ích để debug)
agent_executor = AgentExecutor(agent=agent, tools=tools, verbose=True)

print("--- Tải tài nguyên hoàn tất! Sẵn sàng khởi động API (Bản Nâng Cấp Agent). ---")


# --- 4. ĐỊNH NGHĨA API (Gần như giữ nguyên) ---

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"], 
    allow_headers=["*"],
)

class Question(BaseModel):
    query: str

@app.get("/")
def read_root():
    return {"message": "Chào mừng bạn đến với API Chatbot RAG (Bản Nâng Cấp Agent)!"}

@app.post("/ask")
async def ask_question(question: Question):
    global chat_history  # <-- THÊM DÙNG NÀY VÀO ĐÂY
    """
    Nhận câu hỏi, xử lý bằng Agent và trả về câu trả lời.
    """
    print(f"\nĐã nhận câu hỏi: {question.query}")
    try:
        # NÂNG CẤP: Gọi Agent Executor thay vì qa_chain
        result = await agent_executor.ainvoke({
            "input": question.query,
            "chat_history": chat_history  # <-- SẼ HOẠT ĐỘNG
        })
        
        answer = result.get('output', 'Không tìm thấy câu trả lời.')
        
        # Cập nhật lịch sử chat
        chat_history.append(HumanMessage(content=question.query))
        chat_history.append(AIMessage(content=answer))
        
        # Giữ lịch sử chat ngắn
        if len(chat_history) > 10:
            chat_history = chat_history[-10:]

        print(f"Câu trả lời của Agent: {answer}")
        
        return {
            "answer": answer
        }

    except Exception as e:
        print(f"Lỗi khi xử lý câu hỏi: {e}")
        return {"error": str(e)}
# --- 5. CÁCH CHẠY (Giữ nguyên) ---
# python3 -m uvicorn api:app --reload