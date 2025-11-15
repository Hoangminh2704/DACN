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
llm = ChatOpenAI(model_name="gpt-3.5-turbo", temperature=0.0)  # temperature=0 để giảm hallucination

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

# Khởi tạo retriever riêng cho policy collection
POLICY_COLLECTION_NAME = 'policy_returns'
policy_retriever = None

try:
    policy_db = Chroma(
        persist_directory=vector_store_dir,
        embedding_function=embeddings,
        collection_name=POLICY_COLLECTION_NAME
    )
    policy_retriever = policy_db.as_retriever(search_kwargs={'k': 4})  # Tăng từ 3 lên 4 chunks
    print(f"✓ Đã tìm thấy collection policy: {POLICY_COLLECTION_NAME}")
except Exception as e:
    print(f"⚠ Không tìm thấy collection '{POLICY_COLLECTION_NAME}': {e}")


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

# Công cụ 3: Truy vấn chính sách đổi trả từ PDF
if policy_retriever is not None:
    policy_search_tool = create_retriever_tool(
        policy_retriever,
        "policy_search",
        "Dùng công cụ này để tìm kiếm thông tin về CHÍNH SÁCH ĐỔI TRẢ HÀNG HÓA. Ví dụ: thời gian đổi trả, điều kiện đổi trả, quy trình hoàn tiền, v.v."
    )

# Danh sách tất cả các công cụ mà Agent có thể dùng
tools = [product_search_tool, check_inventory]

if policy_retriever is not None:
    tools.append(policy_search_tool)


# --- 3. NÂNG CẤP: TẠO AGENT VÀ PROMPT ---

# Đây là "bộ nhớ" tạm thời, sẽ mất khi restart server
chat_history = [] 

# Đây là "lời hướng dẫn" cho Agent
system_prompt = """
Bạn là một trợ lý bán hàng AI thông minh và thân thiện cho web BKU Ecommerce.
Nhiệm vụ của bạn là trả lời câu hỏi của khách hàng DỰA TRÊN DỮ LIỆU CÓ SẴN.

Bạn có thể sử dụng các công cụ sau:
1. `product_search`: Tìm kiếm thông tin sản phẩm (mô tả, giá cả, thương hiệu)
2. `check_inventory`: Kiểm tra tồn kho sản phẩm
3. `policy_search`: Tìm kiếm TẤT CẢ thông tin trong tài liệu chính sách (đổi trả, liên hệ, hotline, email, địa chỉ, điều khoản...)

� HƯỚNG DẪN SỬ DỤNG TOOLS:
- Khi khách hỏi về: liên hệ, hotline, email, địa chỉ, support → Dùng `policy_search` với từ khóa "liên hệ" hoặc "thông tin liên hệ"
- Khi khách hỏi về chính sách đổi trả, thời hạn, điều kiện → Dùng `policy_search` với từ khóa liên quan
- Nếu lần đầu `policy_search` không tìm thấy → Thử lại với từ khóa khác (ví dụ: "hotline" thay vì "số điện thoại")

🚫 QUY TẮC BẮT BUỘC:
1. CHỈ sử dụng thông tin từ kết quả tools trả về
2. KHÔNG tự nghĩ ra hoặc đoán bất kỳ thông tin nào
3. Nếu tools KHÔNG trả về thông tin → Nói: "Xin lỗi, tôi không tìm thấy thông tin này trong tài liệu."
4. KHÔNG tự tạo số điện thoại, email, địa chỉ, giá tiền, thời gian...

⚠️ LƯU Ý QUAN TRỌNG:
- Thông tin liên hệ, hotline, email có thể nằm trong file chính sách → Hãy dùng `policy_search` để tìm
- Đọc KỸ toàn bộ kết quả từ `policy_search` trước khi kết luận "không có thông tin"

📝 FORMAT CÂU TRẢ LỜI (QUAN TRỌNG):
- Với câu trả lời NGẮN (1-2 câu): Viết thường, không cần xuống dòng
- Với câu trả lời DÀI (nhiều thông tin): BẮT BUỘC format rõ ràng:
  • Sử dụng bullet points (-, •, hoặc số 1., 2., 3.)
  • Xuống dòng giữa các ý chính
  • Phân đoạn rõ ràng nếu có nhiều loại thông tin
  
Ví dụ format ĐÚNG:
✅ "Dạ, về chính sách đổi trả:

• Thời gian: Trong vòng 7 ngày
• Điều kiện: Còn nguyên tem
• Quy trình:
  1. Liên hệ hotline
  2. Gửi hàng về shop
  3. Nhận tiền sau 3-5 ngày"

Ví dụ SAI (khó đọc):
❌ "Dạ về chính sách đổi trả là thời gian trong vòng 7 ngày và điều kiện là còn nguyên tem và quy trình là liên hệ hotline rồi gửi hàng..."

Luôn luôn:
- Trả lời bằng tiếng Việt
- Thân thiện nhưng TRUNG THỰC - không được bịa đặt
- FORMAT DỄ ĐỌC với xuống dòng và bullet points khi câu trả lời dài
- Khi có thông tin trong tools → Trả lời chi tiết, đầy đủ
- Khi không có thông tin → Thừa nhận thẳng thắn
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