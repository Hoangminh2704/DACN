import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from langchain_openai import OpenAIEmbeddings, ChatOpenAI
from langchain_community.vectorstores import Chroma
from langchain.chains import RetrievalQA
from dotenv import load_dotenv

# --- 1. CÀI ĐẶT VÀ TẢI TÀI NGUYÊN ---

print("Đang tải tài nguyên...")
load_dotenv() # Tải API key từ file .env

# Kiểm tra API key
if os.getenv("OPENAI_API_KEY") is None:
    print("Lỗi: OPENAI_API_KEY không được tìm thấy.")
    exit()

# Đường dẫn đến "bộ nhớ"
vector_store_dir = 'vector_store'

# Khởi tạo các đối tượng
embeddings = OpenAIEmbeddings()
llm = ChatOpenAI(model_name="gpt-3.5-turbo", temperature=0) # Dùng GPT 3.5

# Tải Vector Store (bộ nhớ) đã được tạo ở Giai đoạn 1
try:
    vector_db = Chroma(
        persist_directory=vector_store_dir,
        embedding_function=embeddings
    )
    print("Đã tải Vector Store thành công.")
except Exception as e:
    print(f"Lỗi khi tải Vector Store: {e}")
    print("Bạn đã chạy 'process_data.py' chưa?")
    exit()

# Tạo "bộ truy xuất" (Retriever)
# search_kwargs={'k': 3} nghĩa là lấy 3 kết quả liên quan nhất
retriever = vector_db.as_retriever(search_kwargs={'k': 3})

# Tạo "chuỗi" RAG (RetrievalQA)
# Đây là trái tim của RAG: kết hợp Retriever và LLM
qa_chain = RetrievalQA.from_chain_type(
    llm=llm,
    chain_type="stuff", # "stuff" = nhồi tất cả context vào 1 prompt
    retriever=retriever,
    return_source_documents=True # Trả về nguồn tài liệu
)
print("--- Tải tài nguyên hoàn tất! Sẵn sàng khởi động API. ---")


# --- 2. ĐỊNH NGHĨA API ---

# Khởi tạo ứng dụng FastAPI
app = FastAPI()

# Cấu hình CORS (Quan trọng)
# Cho phép frontend React (chạy ở cổng khác) có thể gọi API này
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Cho phép tất cả (để test)
    allow_credentials=True,
    allow_methods=["*"], # Cho phép tất cả phương thức
    allow_headers=["*"], # Cho phép tất cả headers
)

# Định nghĩa cấu trúc dữ liệu cho câu hỏi (input)
class Question(BaseModel):
    query: str

# --- 3. TẠO ENDPOINT (ĐIỂM GỌI) CHO CHATBOT ---

@app.get("/")
def read_root():
    return {"message": "Chào mừng bạn đến với API Chatbot RAG!"}

@app.post("/ask")
def ask_question(question: Question):
    """
    Nhận câu hỏi từ frontend, xử lý bằng RAG và trả về câu trả lời.
    """
    print(f"\nĐã nhận câu hỏi: {question.query}")
    try:
        # Chạy chuỗi RAG với câu hỏi
        result = qa_chain({"query": question.query})
        
        answer = result.get('result', 'Không tìm thấy câu trả lời.')
        
        # Lấy nguồn (tên sản phẩm) mà RAG đã dùng để trả lời
        sources = []
        if result.get('source_documents'):
            for doc in result['source_documents']:
                sources.append(doc.metadata.get('source', 'Không rõ nguồn'))

        print(f"Câu trả lời: {answer}")
        print(f"Nguồn: {sources}")
        
        # Trả về câu trả lời và nguồn
        return {
            "answer": answer,
            "sources": list(set(sources)) # Dùng set để loại bỏ nguồn trùng lặp
        }

    except Exception as e:
        print(f"Lỗi khi xử lý câu hỏi: {e}")
        return {"error": str(e)}

# --- 4. CÁCH CHẠY (xem ở terminal) ---
# Để chạy API này, mở terminal và gõ:
# uvicorn api:app --reload