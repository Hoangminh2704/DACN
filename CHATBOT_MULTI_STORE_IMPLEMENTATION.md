# 🏪 CHATBOT MULTI-STORE IMPLEMENTATION PLAN

## 📖 Tổng quan
Chuyển đổi chatbot từ single-store sang multi-store architecture, mỗi shop có:
- Sản phẩm riêng (data động)
- Chính sách riêng (data tĩnh: đổi trả, bảo hành, vận chuyển...)

---

## 🎯 MỤC TIÊU

### Yêu cầu chức năng:
1. ✅ Mỗi shop có chatbot riêng, chỉ trả lời về sản phẩm của shop đó
2. ✅ Chatbot hiểu và tuân thủ chính sách của từng shop
3. ✅ API nhận `storeId` hoặc `storeSlug` để xác định shop
4. ✅ Vector store được phân vùng theo shop
5. ✅ Policies có thể là PDF hoặc lưu trong database

---

## 📐 KIẾN TRÚC MỚI

### 1. Database Schema (Prisma)

```prisma
// ============================================
// MỚI: Model lưu chính sách của từng shop
// ============================================
model ShopPolicy {
  id          String   @id @default(uuid())
  storeId     String
  store       Store    @relation(fields: [storeId], references: [id], onDelete: Cascade)
  
  // Loại chính sách
  policyType  String   // "return", "warranty", "shipping", "payment", "privacy"
  
  // Nội dung (có thể dùng 1 trong 2 cách)
  content     String?  @db.Text // Nội dung text thuần (để chatbot học)
  pdfUrl      String?  // Hoặc link đến PDF
  
  // Metadata
  title       String
  description String?
  isActive    Boolean  @default(true)
  
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  @@index([storeId, policyType])
}

// Cập nhật Store model
model Store {
  // ... existing fields ...
  policies    ShopPolicy[]  // Quan hệ 1-n
}
```

### 2. Data Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (Shop Domain)                     │
│  Ví dụ: shop-do-tre-em.bku-ecommerce.com                    │
│  - Lấy storeId/slug từ domain hoặc URL                       │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│              API Request: POST /ask                          │
│  Body: {                                                     │
│    "query": "điện thoại pin trâu",                          │
│    "storeId": "abc-123-xyz"  ◄─── Thêm field này           │
│  }                                                           │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│              Chatbot Agent (sales_agent.py)                  │
│  - Nhận storeId                                             │
│  - Pass storeId vào tools                                   │
└─────────────────────────────────────────────────────────────┘
                              │
                ┌─────────────┴─────────────┐
                ▼                           ▼
┌──────────────────────────┐  ┌──────────────────────────┐
│  Product Search Tool     │  │  Policy Search Tool      │
│  - Filter by storeId     │  │  - Filter by storeId     │
│  - Vector search         │  │  - DB/Vector search      │
└──────────────────────────┘  └──────────────────────────┘
                │                           │
                ▼                           ▼
┌──────────────────────────┐  ┌──────────────────────────┐
│  Vector Store            │  │  ShopPolicy Table        │
│  (ChromaDB)              │  │  (PostgreSQL)            │
│  - Metadata: storeId     │  │  - Filter by storeId     │
└──────────────────────────┘  └──────────────────────────┘
```

---

## 🔨 CÁC BƯỚC THỰC HIỆN

### PHASE 1: Database & Schema (Backend)

#### 1.1 Cập nhật Prisma Schema
```bash
# File: backend/prisma/schema.prisma
# Thêm model ShopPolicy (đã có ở trên)
```

#### 1.2 Migration
```bash
cd backend
npx prisma migrate dev --name add_shop_policy
npx prisma generate
```

#### 1.3 Seed data mẫu (Optional)
Tạo policies mẫu cho 2-3 shops để test.

---

### PHASE 2: Chatbot Backend - Data Preparation

#### 2.1 Sync products từ PostgreSQL → Vector Store (with storeId)

**File mới: `chatbot_backend/scripts/sync_products_by_store.py`**

```python
"""
Đồng bộ products từ PostgreSQL vào Vector Store
với metadata storeId
"""
import psycopg2
from langchain_community.vectorstores import Chroma
from langchain_openai import OpenAIEmbeddings
import json

DATABASE_URL = "postgresql://..."

def sync_products():
    conn = psycopg2.connect(DATABASE_URL)
    cursor = conn.cursor()
    
    # Lấy products với storeId
    cursor.execute("""
        SELECT p.id, p."storeId", p."productName", p.price, 
               p.brand, p.description, p.category
        FROM "Product" p
        WHERE p."storeId" IS NOT NULL
    """)
    
    products = cursor.fetchall()
    
    embeddings = OpenAIEmbeddings()
    vector_db = Chroma(
        persist_directory="vector_store",
        embedding_function=embeddings
    )
    
    documents = []
    metadatas = []
    
    for row in products:
        product_id, store_id, name, price, brand, desc, cat = row
        
        # Document text
        doc_text = f"""
        Sản phẩm: {name}
        Thương hiệu: {brand}
        Giá: {price} VND
        Danh mục: {cat}
        Mô tả: {desc or ''}
        """
        
        documents.append(doc_text)
        metadatas.append({
            "id": str(product_id),
            "storeId": store_id,  # ◄─── QUAN TRỌNG
            "productName": name,
            "price": price,
            "brand": brand,
            "category": cat
        })
    
    vector_db.add_texts(documents, metadatas=metadatas)
    print(f"✅ Synced {len(documents)} products to vector store")
    
    conn.close()

if __name__ == "__main__":
    sync_products()
```

**Chạy:**
```bash
cd chatbot_backend
python scripts/sync_products_by_store.py
```

---

#### 2.2 Sync policies từ Database → Vector Store (optional)

**File mới: `chatbot_backend/scripts/sync_policies.py`**

```python
"""
Đồng bộ shop policies vào vector store riêng
"""
import psycopg2
from langchain_community.vectorstores import Chroma
from langchain_openai import OpenAIEmbeddings

DATABASE_URL = "postgresql://..."

def sync_policies():
    conn = psycopg2.connect(DATABASE_URL)
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT id, "storeId", "policyType", title, content
        FROM "ShopPolicy"
        WHERE "isActive" = true AND content IS NOT NULL
    """)
    
    policies = cursor.fetchall()
    
    embeddings = OpenAIEmbeddings()
    policy_db = Chroma(
        persist_directory="vector_store",
        embedding_function=embeddings,
        collection_name="shop_policies"  # ◄─── Collection riêng
    )
    
    documents = []
    metadatas = []
    
    for row in policies:
        policy_id, store_id, policy_type, title, content = row
        
        doc_text = f"""
        Chính sách: {title}
        Loại: {policy_type}
        Nội dung: {content}
        """
        
        documents.append(doc_text)
        metadatas.append({
            "id": policy_id,
            "storeId": store_id,  # ◄─── QUAN TRỌNG
            "policyType": policy_type,
            "title": title
        })
    
    policy_db.add_texts(documents, metadatas=metadatas)
    print(f"✅ Synced {len(documents)} policies to vector store")
    
    conn.close()

if __name__ == "__main__":
    sync_policies()
```

---

### PHASE 3: Chatbot Backend - Code Updates

#### 3.1 Cập nhật `vector_service.py`

```python
# chatbot_backend/services/vector_service.py

class VectorStoreService:
    # ... existing code ...
    
    def similarity_search_by_store(self, query: str, store_id: str, k: int = 10):
        """
        Tìm kiếm semantic CHỈ trong 1 shop cụ thể
        """
        if not self.vector_db:
            raise ValueError("Vector DB chưa được khởi tạo")
        
        # Filter by storeId in metadata
        results = self.vector_db.similarity_search(
            query, 
            k=k,
            filter={"storeId": store_id}  # ◄─── ChromaDB filtering
        )
        return results
    
    def search_policies_by_store(self, query: str, store_id: str, k: int = 5):
        """
        Tìm kiếm policies của 1 shop cụ thể
        """
        if not self.policy_db:
            return []
        
        results = self.policy_db.similarity_search(
            query,
            k=k,
            filter={"storeId": store_id}  # ◄─── Filter policies
        )
        return results
```

#### 3.2 Cập nhật `product_service.py`

```python
# chatbot_backend/services/product_service.py

class ProductService:
    # ... existing methods ...
    
    @staticmethod
    def search_products(query: str, store_id: str, limit: int = 10):
        """
        Tìm kiếm semantic với price filtering + STORE FILTERING
        """
        price_filters = price_service.extract_price_from_query(query)
        expanded_query = ProductService.expand_query(query)
        
        # ◄─── THÊM STORE_ID
        results = vector_service.similarity_search_by_store(
            expanded_query, 
            store_id=store_id,  # ◄─── Chỉ search trong shop này
            k=limit * 2
        )
        
        # ... rest of filtering logic ...
```

#### 3.3 Cập nhật Tools

**File: `chatbot_backend/tools/product_search.py`**

```python
from langchain.tools import tool

@tool
def product_search_tool(query: str, store_id: str) -> str:
    """
    Tìm kiếm sản phẩm TRONG PHẠM VI 1 SHOP cụ thể.
    
    Args:
        query: Câu hỏi tìm kiếm
        store_id: ID của shop (được pass từ API)
    """
    from services.product_service import product_service
    
    result = product_service.search_products(
        query, 
        store_id=store_id,  # ◄─── Pass store_id
        limit=10
    )
    
    # ... format response ...
```

**File: `chatbot_backend/tools/policy_search.py`**

```python
from langchain.tools import tool

@tool
def policy_search_tool(query: str, store_id: str) -> str:
    """
    Tìm kiếm chính sách (đổi trả, bảo hành...) của 1 SHOP cụ thể.
    
    Args:
        query: Câu hỏi về chính sách
        store_id: ID của shop
    """
    from services.vector_service import vector_service
    
    results = vector_service.search_policies_by_store(
        query, 
        store_id=store_id,  # ◄─── Filter theo shop
        k=5
    )
    
    if not results:
        return "Không tìm thấy thông tin chính sách."
    
    # Format response
    response = "Chính sách của shop:\n\n"
    for doc in results:
        response += f"- {doc.page_content}\n\n"
    
    return response
```

#### 3.4 Cập nhật Agent

**File: `chatbot_backend/agents/sales_agent.py`**

```python
# Cập nhật system prompt để biết về multi-store

system_prompt = """
Bạn là trợ lý bán hàng THÔNG MINH cho 1 shop cụ thể trên nền tảng BKU Ecommerce.

QUAN TRỌNG:
- Bạn CHỈ được trả lời về sản phẩm và chính sách của SHOP HIỆN TẠI
- KHÔNG gợi ý sản phẩm của shop khác
- KHÔNG so sánh với shop khác
- Nếu khách hỏi ngoài phạm vi shop, hãy lịch sự từ chối

... (giữ nguyên phần còn lại)
"""

# Cập nhật hàm create agent để nhận store_id
def create_sales_agent(store_id: str):
    """
    Tạo agent cho 1 shop cụ thể
    """
    # Bind store_id vào tools
    tools_with_store = [
        product_search_tool.bind(store_id=store_id),
        policy_search_tool.bind(store_id=store_id)
    ]
    
    # ... rest of agent creation ...
```

#### 3.5 Cập nhật API

**File: `chatbot_backend/api.py`**

```python
class Question(BaseModel):
    query: str
    storeId: str  # ◄─── BẮT BUỘC

@app.post("/ask")
async def ask_question(question: Question):
    """
    Endpoint chat với AI agent của 1 shop cụ thể
    """
    store_id = question.storeId
    
    if not store_id:
        return {"error": "storeId is required"}
    
    print(f"\n💬 Question: {question.query} | Store: {store_id}")
    
    try:
        # Tạo agent cho shop này
        agent = create_sales_agent(store_id)
        
        result = await agent.ainvoke({
            "input": question.query,
            "chat_history": chat_history.get(store_id, [])  # History per store
        })
        
        answer = result.get('output', 'Không tìm thấy câu trả lời.')
        
        # Update history per store
        if store_id not in chat_history:
            chat_history[store_id] = []
        
        chat_history[store_id].append(HumanMessage(content=question.query))
        chat_history[store_id].append(AIMessage(content=answer))
        
        if len(chat_history[store_id]) > 6:
            chat_history[store_id] = chat_history[store_id][-6:]
        
        return {"answer": answer}
    
    except Exception as e:
        print(f"❌ Error: {e}")
        return {"error": str(e)}
```

---

### PHASE 4: Frontend Integration

#### 4.1 Lấy storeId/slug từ domain

**File: `DACN/src/services/chatbotService.ts`** (hoặc tương tự)

```typescript
// Hàm lấy storeId/slug từ URL hoặc context
export const getCurrentStoreId = (): string => {
  // Option 1: Từ subdomain
  // Ví dụ: shop-do-tre-em.bku-ecommerce.com
  const subdomain = window.location.hostname.split('.')[0];
  return subdomain;
  
  // Option 2: Từ URL path
  // Ví dụ: bku-ecommerce.com/shop/shop-do-tre-em
  const pathSegments = window.location.pathname.split('/');
  return pathSegments[2]; // shop slug
  
  // Option 3: Từ Redux store / Context
  // return useAppSelector(state => state.store.currentStoreId);
};

export const sendChatMessage = async (message: string) => {
  const storeId = getCurrentStoreId();
  
  const response = await fetch('http://localhost:8000/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: message,
      storeId: storeId  // ◄─── Pass storeId
    })
  });
  
  const data = await response.json();
  return data.answer;
};
```

---

## 🎨 UI/UX CHO SHOP ADMIN

### Trang quản lý Policies (Backend Admin)

```
┌─────────────────────────────────────────────┐
│  Quản lý Chính sách Shop                    │
├─────────────────────────────────────────────┤
│                                             │
│  [+ Thêm chính sách mới]                   │
│                                             │
│  ┌──────────────────────────────────────┐  │
│  │ 📄 Chính sách đổi trả hàng           │  │
│  │ Loại: Đổi trả                        │  │
│  │ Trạng thái: Đang hoạt động          │  │
│  │ [Sửa] [Xóa]                         │  │
│  └──────────────────────────────────────┘  │
│                                             │
│  ┌──────────────────────────────────────┐  │
│  │ 🛡️ Chính sách bảo hành               │  │
│  │ Loại: Bảo hành                       │  │
│  │ Trạng thái: Đang hoạt động          │  │
│  │ [Sửa] [Xóa]                         │  │
│  └──────────────────────────────────────┘  │
│                                             │
└─────────────────────────────────────────────┘
```

**Form thêm/sửa Policy:**
```
┌─────────────────────────────────────────────┐
│  Thêm Chính sách mới                        │
├─────────────────────────────────────────────┤
│  Tiêu đề: [                              ]  │
│  Loại:    [▼ Chính sách đổi trả          ]  │
│           Options: Đổi trả, Bảo hành,       │
│           Vận chuyển, Thanh toán, Bảo mật   │
│                                             │
│  Nội dung:                                  │
│  ┌───────────────────────────────────────┐ │
│  │ [Rich text editor hoặc Markdown]      │ │
│  │                                       │ │
│  │ Ví dụ:                                │ │
│  │ - Đổi trả trong 7 ngày                │ │
│  │ - Sản phẩm còn nguyên tem             │ │
│  │ - Hoàn tiền 100%                      │ │
│  └───────────────────────────────────────┘ │
│                                             │
│  Hoặc upload PDF: [Chọn file]              │
│                                             │
│  [Hủy]  [Lưu chính sách]                   │
└─────────────────────────────────────────────┘
```

---

## 📊 CRON JOB / WEBHOOK ĐỂ SYNC DATA

### Option 1: Cron Job (định kỳ)

```python
# chatbot_backend/scripts/cron_sync.py

import schedule
import time
from sync_products_by_store import sync_products
from sync_policies import sync_policies

def job():
    print("🔄 Bắt đầu sync data...")
    sync_products()
    sync_policies()
    print("✅ Sync xong!")

# Chạy mỗi 1 giờ
schedule.every(1).hours.do(job)

while True:
    schedule.run_pending()
    time.sleep(60)
```

### Option 2: Webhook từ Backend (realtime)

**File: `backend/src/controllers/ProductController.ts`**

```typescript
import axios from 'axios';

const CHATBOT_WEBHOOK = 'http://localhost:8000/webhook/product-updated';

export const updateProduct = async (req, res) => {
  // ... update product in PostgreSQL ...
  
  // Trigger chatbot sync
  try {
    await axios.post(CHATBOT_WEBHOOK, {
      action: 'update',
      productId: product.id,
      storeId: product.storeId
    });
  } catch (error) {
    console.error('Failed to notify chatbot:', error);
  }
  
  res.json({ success: true });
};
```

**File: `chatbot_backend/api.py`**

```python
@app.post("/webhook/product-updated")
async def webhook_product_updated(data: dict):
    """
    Webhook nhận thông báo khi có sản phẩm mới/cập nhật
    """
    product_id = data.get("productId")
    store_id = data.get("storeId")
    
    # Re-sync product này vào vector store
    # ... implementation ...
    
    return {"status": "ok"}
```

---

## 🧪 TESTING

### Test Case 1: Shop bán đồ trẻ em
```bash
curl -X POST http://localhost:8000/ask \
  -H "Content-Type: application/json" \
  -d '{
    "query": "Có xe đẩy em bé nào tốt không?",
    "storeId": "shop-do-tre-em-abc"
  }'

# Expected: Chỉ trả về xe đẩy của shop đó
```

### Test Case 2: Shop bán điện tử
```bash
curl -X POST http://localhost:8000/ask \
  -H "Content-Type: application/json" \
  -d '{
    "query": "laptop chơi game dưới 20 triệu",
    "storeId": "shop-dien-tu-xyz"
  }'

# Expected: Chỉ trả về laptop của shop điện tử
```

### Test Case 3: Chính sách đổi trả
```bash
curl -X POST http://localhost:8000/ask \
  -H "Content-Type: application/json" \
  -d '{
    "query": "shop có đổi trả hàng không?",
    "storeId": "shop-do-tre-em-abc"
  }'

# Expected: Trả về chính sách đổi trả của shop đồ trẻ em
```

---

## 🚀 DEPLOYMENT CHECKLIST

- [ ] Phase 1: Database migration (add ShopPolicy model)
- [ ] Phase 2: Seed sample policies for 2-3 shops
- [ ] Phase 3: Update chatbot code (vector_service, product_service, tools)
- [ ] Phase 4: Sync existing products with storeId to vector store
- [ ] Phase 5: Update frontend to pass storeId in API calls
- [ ] Phase 6: Test với ít nhất 2 shops khác nhau
- [ ] Phase 7: Setup cron job hoặc webhook để sync realtime
- [ ] Phase 8: Deploy chatbot backend
- [ ] Phase 9: Monitor logs và fix bugs

---

## 📝 NOTES & RECOMMENDATIONS

### 1. ChromaDB Filtering Performance
- ChromaDB hỗ trợ metadata filtering tốt
- Với < 100k documents, performance vẫn OK
- Nếu scale lớn hơn, cân nhắc Pinecone hoặc Weaviate

### 2. Policies Management
- **Khuyến nghị**: Lưu policies trong DB (ShopPolicy model)
- **Lý do**:
  - Dễ edit qua UI admin
  - Không cần upload/parse PDF
  - Search nhanh hơn
- **Nếu dùng PDF**: Dùng `PyPDFLoader` từ LangChain để parse

### 3. Realtime Sync
- **Cron job**: Đơn giản, phù hợp với data ít thay đổi
- **Webhook**: Realtime, phù hợp với data thay đổi nhiều
- **Hybrid**: Webhook cho urgent updates, cron job để double-check

### 4. Chat History
- Hiện tại lưu in-memory → mất khi restart
- **Cải tiến**: Lưu vào Redis hoặc PostgreSQL
- **Schema**: `ChatHistory(userId, storeId, messages, timestamp)`

### 5. Cost Optimization
- Mỗi shop có vector store riêng → tốn storage
- **Alternative**: Dùng 1 vector store chung, filter by metadata (đang dùng)
- **Trade-off**: Filtering có thể chậm hơn 1 chút, nhưng tiết kiệm storage

---

## 🎯 NEXT STEPS

1. Review plan này với team
2. Tôi sẽ implement từng phase nếu bạn đồng ý
3. Test kỹ với 2-3 shops mẫu
4. Deploy và monitor

---

**Bạn muốn tôi bắt đầu implement từ phase nào?**
- Phase 1: Database (migration + seed)
- Phase 2: Chatbot code updates
- Phase 3: Frontend integration
- Hoặc tôi có thể làm tất cả các phase luôn?
