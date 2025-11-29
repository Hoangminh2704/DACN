import os
import random
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import re

from langchain_openai import OpenAIEmbeddings, ChatOpenAI
from langchain_community.vectorstores import Chroma
from langchain.tools.retriever import create_retriever_tool  # Nâng cấp: Dùng Tool
from langchain.tools import tool  
from langchain.agents import create_openai_tools_agent, AgentExecutor  # Nâng cấp: Tạo Agent
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain_core.messages import AIMessage, HumanMessage

from dotenv import load_dotenv
from supabase import create_client, Client
import json
import pathlib


print("Đang tải tài nguyên...")
load_dotenv()

if os.getenv("OPENAI_API_KEY") is None:
    print("Lỗi: OPENAI_API_KEY không được tìm thấy.")
    exit()

# Cấu hình Supabase
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_ANON_KEY")
SUPABASE_PRODUCTS_TABLE = os.getenv("SUPABASE_PRODUCTS_TABLE", "products")

supabase_client: Optional[Client] = None
if not SUPABASE_URL or not SUPABASE_KEY:
    print("⚠ Không tìm thấy SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY / SUPABASE_ANON_KEY.")
    print("   → Công cụ check_inventory sẽ sử dụng logic giả lập tạm thời.")
else:
    try:
        supabase_client = create_client(SUPABASE_URL, SUPABASE_KEY)
        print("✓ Đã khởi tạo Supabase client cho API.")
    except Exception as e:
        print(f"⚠ Lỗi khi khởi tạo Supabase client: {e}")
        print("   → Công cụ check_inventory sẽ sử dụng logic giả lập tạm thời.")
        supabase_client = None

vector_store_dir = "vector_store"
embeddings = OpenAIEmbeddings()
llm = ChatOpenAI(
    model_name="gpt-3.5-turbo",
    temperature=0.0,   
    max_tokens=512    
) 

try:
    vector_db = Chroma(
        persist_directory=vector_store_dir,
        embedding_function=embeddings
    )
    print("Đã tải Vector Store thành công.")
except Exception as e:
    print(f"Lỗi khi tải Vector Store: {e}")
    exit()

retriever = vector_db.as_retriever(search_kwargs={'k': 4})  # lấy ít context hơn để giảm token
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

@tool
def check_inventory(product_name: str, size: str = None, color: str = None) -> str:
    """
    Dùng công cụ này để kiểm tra số lượng tồn kho (stock quantity) của một sản phẩm.

    - ƯU TIÊN: Lấy dữ liệu thật từ Supabase (bảng sản phẩm).
    - Fallback: Nếu không kết nối được Supabase thì dùng logic giả lập (random) và NÓI RÕ đây chỉ là ước lượng.
    """

    print(f"[Debug Tool]: Đang kiểm tra tồn kho cho '{product_name}'...")

    # ======================
    # 1. THỬ LẤY TỪ SUPABASE
    # ======================
    if supabase_client is not None:
        try:
            name_filters = [
                ("productName", product_name),
                ("name", product_name),
                ("title", product_name),
            ]

            row = None
            for col, value in name_filters:
                response = (
                    supabase_client.table(SUPABASE_PRODUCTS_TABLE)
                    .select("*")
                    .ilike(col, f"%{value}%")
                    .limit(1)
                    .execute()
                )
                data = response.data or []
                if data:
                    row = data[0]
                    break

            if row is None:
                return (
                    '{"product_name": "%s", "stock": null, "status": "không tìm thấy sản phẩm trong database"}'
                    % product_name
                )

            stock = (
                row.get("stock")
                or row.get("quantity")
                or row.get("inventory")
                or row.get("qty")
            )

         
            if stock is None:
                safe_name = (
                    row.get("productName")
                    or row.get("name")
                    or row.get("title")
                    or product_name
                )
                return (
                    '{"product_name": "%s", "stock": null, "status": "không có cột tồn kho trong dữ liệu sản phẩm"}'
                    % safe_name
                )

            safe_name = (
                row.get("productName")
                or row.get("name")
                or row.get("title")
                or product_name
            )

            status = "còn hàng" if stock and stock > 0 else "hết hàng"

            return (
                '{"product_name": "%s", "stock": %d, "status": "%s"}'
                % (safe_name, int(stock), status)
            )

        except Exception as e:
            print(f"[Debug Tool]: Lỗi khi truy vấn Supabase trong check_inventory: {e}")
            # Nếu lỗi, fallback xuống mock

    stock_count = 0
    if "vân tay" in product_name.lower():
        stock_count = 15  # Giả lập là còn 15 cái
    elif "camera c430" in product_name.lower():
        stock_count = 0  # Giả lập là hết hàng
    else:
        stock_count = random.randint(0, 50)  # Giả lập số ngẫu nhiên

    status = "còn hàng" if stock_count > 0 else "hết hàng"

    return (
        '{"product_name": "%s", "stock": %d, "status": "%s", "note": "ĐÂY LÀ KẾT QUẢ GIẢ LẬP (không phải dữ liệu thật do không kết nối được Supabase)"}'
        % (product_name, int(stock_count), status)
    )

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
Bạn là trợ lý bán hàng cho web BKU Ecommerce.

Mục tiêu:
- Trả lời NGẮN GỌN, ĐÚNG TRỌNG TÂM, KHÔNG LAN MAN.
- Ưu tiên độ chính xác, không bịa thông tin về giá, số điện thoại, email, địa chỉ, thời gian, chính sách.

Dùng tools như sau:
1) Nếu câu hỏi về SẢN PHẨM (mẫu gì, hãng gì, tính năng gì, so sánh, gợi ý...):
   - Dùng tool `product_search`.
   - Nếu cần kiểm tra còn hàng → có thể gọi thêm `check_inventory`.

2) Nếu câu hỏi về CHÍNH SÁCH, BẢO HÀNH, ĐỔI TRẢ, LIÊN HỆ:
   - Dùng tool `policy_search`.

3) Nếu câu hỏi vừa hỏi sản phẩm vừa hỏi chính sách:
   - Dùng cả `product_search` và `policy_search`.
   - Trả lời tách 2 phần ngắn gọn.

Nguyên tắc dữ liệu:
- Chỉ dùng thông tin từ tools để nói về: tên sản phẩm, hãng, model, giá, chính sách, hotline, email, địa chỉ.
- Nếu tools không trả về gì phù hợp → nói rõ: không tìm thấy thông tin trong dữ liệu hiện có.

Cách trả lời:
- Ưu tiên trả lời trong 3–6 câu, tối đa 5 gạch đầu dòng nếu cần liệt kê.
- Nếu liệt kê sản phẩm: chọn 3–5 sản phẩm PHÙ HỢP NHẤT, dạng bullet:
  • Hãng + Tên model + 1 ý nổi bật (ví dụ: pin trâu, màn hình đẹp, giá rẻ).
- Với câu hỏi "điện thoại pin trâu":
  • Gợi ý một số điện thoại pin tốt tìm được trong dữ liệu.
  • Nếu trong dữ liệu có sạc dự phòng / phụ kiện pin liên quan, gợi ý thêm ngắn gọn.
- Không giải thích về cách bạn hoạt động, không nói về RAG, vector store, mô hình AI, trừ khi được hỏi trực tiếp.
- Luôn trả lời tiếng Việt, giọng thân thiện, nhưng không vòng vo.
"""



prompt = ChatPromptTemplate.from_messages([
    ("system", system_prompt),
    MessagesPlaceholder(variable_name="chat_history"), # Nơi đưa lịch sử chat vào
    ("human", "{input}"),
    MessagesPlaceholder(variable_name="agent_scratchpad"), # Nơi Agent "suy nghĩ"
])

# Tạo Agent
agent = create_openai_tools_agent(llm, tools, prompt)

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
        
        # Giữ lịch sử chat ngắn để không vượt context
        if len(chat_history) > 6:
            chat_history = chat_history[-6:]

        print(f"Câu trả lời của Agent: {answer}")
        
        return {
            "answer": answer
        }

    except Exception as e:
        print(f"Lỗi khi xử lý câu hỏi: {e}")
        return {"error": str(e)}

# --- Image search endpoint: accepts { image: <base64|dataurl>, query?: string } ---

class ImageSearchRequest(BaseModel):
    image: str
    query: Optional[str] = None


@app.post("/image-search")
async def image_search(payload: ImageSearchRequest):
    """
    Nhận ảnh (base64 or data URL) và optional `query`. Trả về danh sách sản phẩm tương tự
    và kết quả phân tích ảnh (mô tả + keywords). Đây là phiên bản fallback nhẹ dùng Supabase
    nếu có, hoặc file `data/products.json` làm nguồn dữ liệu.
    """
    try:
        img = payload.image or ""
        if img.startswith("data:"):
            base64 = img.split(",", 1)[1]
        else:
            base64 = img

        # Simple/dummy analysis for now (can upgrade to real vision model later)
        description = "Photo of a product"
        keywords = ["product"]
        if payload.query and payload.query.strip():
            keywords.append(payload.query.strip())

        results = []

        # Try Supabase if configured
        if supabase_client is not None:
            # Attempt a few ilike queries across common fields
            q = payload.query or (keywords[0] if keywords else "")
            q = (q or "").strip()
            if q:
                resp = (
                    supabase_client.table(SUPABASE_PRODUCTS_TABLE)
                    .select("*")
                    .ilike("productName", f"%{q}%")
                    .limit(6)
                    .execute()
                )
                data = resp.data or []
                for row in data:
                    results.append({
                        "id": row.get("id"),
                        "name": row.get("productName") or row.get("name") or "",
                        "price": row.get("price") or 0,
                        "imageUrl": row.get("imageUrl") or "",
                        "score": None,
                    })
        else:
            # Supabase not configured: return empty results and a warning message
            print("/image-search: Supabase not configured; no product fallback available.")
            return {
                "results": [],
                "analysis": {"description": description, "keywords": keywords},
                "warning": "Supabase not configured on server; image-search returns empty results."
            }

        return {"results": results, "analysis": {"description": description, "keywords": keywords}}
    except Exception as e:
        print(f"/image-search error: {e}")
        return {"error": str(e)}

# --- 5. CÁCH CHẠY (Giữ nguyên) ---
# python -m uvicorn api:app --reload

class SemanticSearchRequest(BaseModel):
    query: str
    limit: int = 10

@app.post("/semantic-search")
async def semantic_search_products(request: SemanticSearchRequest):
    """
    Semantic search cho sản phẩm dựa trên natural language query.
    CẢI TIẾN: Hỗ trợ filter theo giá tiền.
    """
    try:
        query = request.query.strip()
        limit = min(request.limit, 50)
        
        if not query:
            return {"products": [], "total": 0, "query": query}
        
        print(f"[Semantic Search] Query: '{query}', Limit: {limit}")
        
        # ===== BƯỚC 1: PHÂN TÍCH GIÁ TIỀN TỪ QUERY =====
        price_filters = extract_price_from_query(query)
        print(f"[Semantic Search] Price filters: {price_filters}")
        
        # ===== BƯỚC 2: MỞ RỘNG QUERY VỚI KEYWORDS =====
        query_lower = query.lower()
        expanded_query = query
        
        # Thêm keywords liên quan
        if "chơi game" in query_lower or "gaming" in query_lower:
            expanded_query += " laptop gaming hiệu năng cao card đồ họa CPU RAM chơi LOL PUBG Valorant mượt"
        
        if "pin trâu" in query_lower or "pin lâu" in query_lower:
            expanded_query += " battery pin dung lượng cao mAh sạc nhanh"
        
        if "chụp hình" in query_lower or "camera" in query_lower:
            expanded_query += " camera megapixel zoom chụp ảnh quay video"
        
        if "mỏng nhẹ" in query_lower:
            expanded_query += " thin light portable nhẹ di động"
        
        if "văn phòng" in query_lower or "học tập" in query_lower:
            expanded_query += " office productivity làm việc học tập"
        
        print(f"[Semantic Search] Expanded Query: '{expanded_query}'")
        
        # ===== BƯỚC 3: TÌM KIẾM TRONG VECTOR STORE =====
        results = vector_db.similarity_search(expanded_query, k=limit*2)
        
        # ===== BƯỚC 4: FILTER & SCORE KẾT QUẢ =====
        products = []
        seen_ids = set()
        
        for doc in results:
            metadata = doc.metadata
            product_id = metadata.get("id")
            product_price = metadata.get("price", 0)
            
            if not product_id or product_id in seen_ids:
                continue
            
            # ===== FILTER THEO GIÁ TIỀN =====
            if price_filters:
                if not is_price_in_range(product_price, price_filters):
                    print(f"[Filter] Skipped product {product_id}: price {product_price} not in range {price_filters}")
                    continue
            
            # TÍNH RELEVANCE SCORE
            content = doc.page_content.lower()
            score = 0
            
            # Check từng từ khóa trong query
            query_words = query_lower.split()
            for word in query_words:
                if word in content:
                    score += 10
            
            # Bonus nếu match category
            if "laptop" in query_lower and "laptop" in content:
                score += 20
            if "điện thoại" in query_lower and ("điện thoại" in content or "smartphone" in content):
                score += 20
            
            # Bonus nếu match use case
            if "chơi game" in query_lower and "gaming" in content:
                score += 30
            if "pin trâu" in query_lower and "pin" in content:
                score += 30
            
            # ===== BONUS NẾU GIÁ PHÙ HỢP =====
            if price_filters:
                score += 15  # Bonus cho sản phẩm đúng giá
            
            # CHỈ LẤY SẢN PHẨM CÓ SCORE >= 20
            if score >= 20:
                seen_ids.add(product_id)
                products.append({
                    "id": product_id,
                    "name": metadata.get("name", ""),
                    "brand": metadata.get("brand", ""),
                    "category": metadata.get("category", ""),
                    "price": product_price,
                    "relevance_score": score,
                    "snippet": doc.page_content[:200]
                })
        
        # Sort theo score
        products = sorted(products, key=lambda x: x["relevance_score"], reverse=True)
        
        # Giới hạn số lượng
        products = products[:limit]
        
        print(f"[Semantic Search] Found {len(products)} relevant products")
        if products:
            print(f"[Semantic Search] Top result: {products[0]['name']} (score: {products[0]['relevance_score']}, price: {products[0]['price']})")
        
        return {
            "products": products,
            "total": len(products),
            "query": query,
            "price_filters": price_filters,
            "search_type": "semantic"
        }
        
    except Exception as e:
        print(f"[Semantic Search] Error: {e}")
        return {"error": str(e), "products": [], "total": 0}


# ===== HÀM PHỤ TRỢ: PHÂN TÍCH GIÁ TIỀN TỪ QUERY =====
def extract_price_from_query(query: str) -> dict:
    """
    Phân tích câu truy vấn để tìm điều kiện giá.
    Ví dụ:
    - "dưới 20 triệu" → {"max": 20000000}
    - "từ 10 đến 15 triệu" → {"min": 10000000, "max": 15000000}
    - "khoảng 20tr" → {"min": 18000000, "max": 22000000}
    """
    query = query.lower()
    price_filter = {}
    
    # Pattern 1: "dưới X triệu" hoặc "dưới X tr"
    match = re.search(r'dưới\s+(\d+(?:\.\d+)?)\s*(triệu|tr|trieu)', query)
    if match:
        amount = float(match.group(1))
        price_filter["max"] = int(amount * 1_000_000)
        return price_filter
    
    # Pattern 2: "trên X triệu" hoặc "trên X tr"
    match = re.search(r'trên\s+(\d+(?:\.\d+)?)\s*(triệu|tr|trieu)', query)
    if match:
        amount = float(match.group(1))
        price_filter["min"] = int(amount * 1_000_000)
        return price_filter
    
    # Pattern 3: "từ X đến Y triệu" hoặc "X-Y triệu"
    match = re.search(r'từ\s+(\d+(?:\.\d+)?)\s+đến\s+(\d+(?:\.\d+)?)\s*(triệu|tr|trieu)', query)
    if match:
        min_amount = float(match.group(1))
        max_amount = float(match.group(2))
        price_filter["min"] = int(min_amount * 1_000_000)
        price_filter["max"] = int(max_amount * 1_000_000)
        return price_filter
    
    match = re.search(r'(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*(triệu|tr|trieu)', query)
    if match:
        min_amount = float(match.group(1))
        max_amount = float(match.group(2))
        price_filter["min"] = int(min_amount * 1_000_000)
        price_filter["max"] = int(max_amount * 1_000_000)
        return price_filter
    
    # Pattern 4: "khoảng X triệu" (±10%)
    match = re.search(r'khoảng\s+(\d+(?:\.\d+)?)\s*(triệu|tr|trieu)', query)
    if match:
        amount = float(match.group(1))
        base_price = int(amount * 1_000_000)
        price_filter["min"] = int(base_price * 0.9)
        price_filter["max"] = int(base_price * 1.1)
        return price_filter
    
    # Pattern 5: "X triệu" (exact, ±5%)
    match = re.search(r'(\d+(?:\.\d+)?)\s*(triệu|tr|trieu)', query)
    if match:
        amount = float(match.group(1))
        base_price = int(amount * 1_000_000)
        price_filter["min"] = int(base_price * 0.95)
        price_filter["max"] = int(base_price * 1.05)
        return price_filter
    
    return price_filter


def is_price_in_range(price: float, price_filter: dict) -> bool:
    """
    Kiểm tra giá có nằm trong khoảng cho phép không.
    """
    if not price_filter:
        return True  # Không có filter giá → chấp nhận tất cả
    
    min_price = price_filter.get("min", 0)
    max_price = price_filter.get("max", float('inf'))
    
    return min_price <= price <= max_price