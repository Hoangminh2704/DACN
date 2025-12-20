# 🤖 Chatbot Multi-Store - Setup & Usage Guide

## 📚 Tổng quan

Chatbot đã được nâng cấp để hỗ trợ **multi-store** (nhiều shop), mỗi shop có:
- ✅ Sản phẩm riêng (data động)
- ✅ Chính sách riêng (data tĩnh: đổi trả, bảo hành, vận chuyển...)
- ✅ **Auto-sync realtime** khi có thay đổi

---

## 🚀 Cài đặt & Khởi chạy

### 1. Cài đặt dependencies (Python)

```bash
cd chatbot_backend
pip install psycopg2-binary pypdf requests
```

### 2. Cấu hình .env

Thêm `DATABASE_URL` vào `chatbot_backend/.env`:

```env
# Existing
OPENAI_API_KEY=your_key_here

# NEW: PostgreSQL connection (copy từ backend/.env)
DATABASE_URL=postgresql://postgres.xxx:password@aws-1-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true
```

### 3. Sync data lần đầu

```bash
# Sync tất cả products vào ChromaDB
python scripts/sync_products.py

# Hoặc sync riêng 1 shop
python scripts/sync_products.py --store-id bk-smart-home
```

### 4. Khởi động chatbot API

```bash
python -m uvicorn api:app --reload --host 127.0.0.1 --port 8000
```

✅ Chatbot API: http://localhost:8000  
📖 Docs: http://localhost:8000/docs

---

## 📡 API Endpoints

### 1. Chat với chatbot (Multi-Store)

**POST** `/ask`

```json
{
  "query": "có đèn led thông minh không?",
  "storeId": "bk-smart-home"  // ◄─── QUAN TRỌNG
}
```

**Response:**
```json
{
  "answer": "Dạ có ạ! Shop có một số mẫu đèn LED thông minh:\n\n• Đèn LED RGB - 2.300.000đ\n• Đèn cảm ứng Panasonic - 4.900.000đ...",
  "storeId": "bk-smart-home"
}
```

**Lưu ý:**
- Nếu **không truyền `storeId`**: Chatbot sẽ search tất cả shops (backward compatible)
- Nếu **có `storeId`**: Chatbot CHỈ trả lời về sản phẩm/chính sách của shop đó

---

### 2. Webhook Auto-Sync

**POST** `/webhook/sync`

Backend tự động gọi endpoint này khi:
- Thêm/sửa/xóa Product
- Thêm/sửa/xóa ShopPolicy

```json
{
  "action": "create",  // "create" | "update" | "delete"
  "entityType": "product",  // "product" | "policy"
  "storeId": "bk-smart-home"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Synced products for store bk-smart-home"
}
```

---

## 🛠️ Backend Integration

### 1. Product Operations (Auto-sync)

Khi tạo/sửa/xóa product, backend sẽ **tự động trigger chatbot sync**:

```typescript
// backend/src/controllers/ProductController.ts

// Sau khi tạo product
const newProduct = await ProductService.createProduct({...});

// 🔄 Auto-sync (async, không chờ)
ChatbotSyncService.syncProducts(storeId, 'create');
```

### 2. Shop Policy CRUD

**GET** `/api/stores/:storeId/policies`
```typescript
// Lấy tất cả policies của shop
GET /api/stores/bk-smart-home/policies
```

**POST** `/api/stores/:storeId/policies`
```typescript
POST /api/stores/bk-smart-home/policies
Body: {
  "policyType": "return",  // "return", "warranty", "shipping", "payment"
  "title": "Chính sách đổi trả hàng",
  "content": "Shop hỗ trợ đổi trả trong 7 ngày...",
  "pdfUrl": "https://example.com/policy.pdf"  // Optional
}
```

**PUT** `/api/stores/:storeId/policies/:id`
```typescript
PUT /api/stores/bk-smart-home/policies/abc-123
Body: {
  "title": "Chính sách đổi trả cập nhật",
  "content": "...",
  "isActive": true
}
```

**DELETE** `/api/stores/:storeId/policies/:id`
```typescript
DELETE /api/stores/bk-smart-home/policies/abc-123
```

---

## 🧪 Testing

### Test 1: Chat về sản phẩm của 1 shop

```bash
curl -X POST http://localhost:8000/ask \
  -H "Content-Type: application/json" \
  -d '{
    "query": "có đèn led thông minh không?",
    "storeId": "bk-smart-home"
  }'
```

**Expected:** Chỉ trả về đèn LED của shop "bk-smart-home"

### Test 2: Chat về chính sách

Trước tiên, tạo policy:

```bash
curl -X POST http://localhost:3000/api/stores/bk-smart-home/policies \
  -H "Content-Type: application/json" \
  -d '{
    "policyType": "return",
    "title": "Chính sách đổi trả hàng",
    "content": "Shop hỗ trợ đổi trả trong 7 ngày với điều kiện: sản phẩm còn nguyên tem, chưa qua sử dụng. Hoàn tiền 100% giá trị đơn hàng."
  }'
```

Sau đó chat:

```bash
curl -X POST http://localhost:8000/ask \
  -H "Content-Type: application/json" \
  -d '{
    "query": "shop có chính sách đổi trả không?",
    "storeId": "bk-smart-home"
  }'
```

**Expected:** Chatbot trả lời chính sách đổi trả của shop

### Test 3: Auto-sync khi thêm product

1. Thêm product mới qua API backend:
```bash
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "storeId": "bk-smart-home",
    "name": "Đèn LED mới test",
    "price": 1000000,
    "quantity": 50
  }'
```

2. Backend sẽ tự động gọi webhook `/webhook/sync`

3. Chat để kiểm tra:
```bash
curl -X POST http://localhost:8000/ask \
  -H "Content-Type: application/json" \
  -d '{
    "query": "có đèn led mới test không?",
    "storeId": "bk-smart-home"
  }'
```

**Expected:** Chatbot biết về sản phẩm mới (đã được sync)

---

## 📁 File Structure

```
chatbot_backend/
├── scripts/
│   ├── sync_products.py      # Sync products → ChromaDB
│   └── sync_policies.py      # Sync policies → ChromaDB
├── services/
│   ├── vector_service.py     # ChromaDB wrapper (with store filter)
│   └── product_service.py    # Product search logic
├── tools/
│   ├── product_search.py     # LangChain tool (store-aware)
│   └── policy_search.py      # LangChain tool (store-aware)
├── agents/
│   └── sales_agent.py        # Multi-store agent
└── api.py                    # FastAPI app (with webhook)

backend/
├── src/
│   ├── controllers/
│   │   ├── ProductController.ts      # Auto-trigger sync
│   │   └── ShopPolicyController.ts   # CRUD policies
│   ├── services/
│   │   └── ChatbotSyncService.ts     # Call chatbot webhook
│   └── routes/
│       └── policyRoutes.ts           # Policy API routes
└── prisma/
    └── schema.prisma                 # ShopPolicy model
```

---

## 🔄 Auto-Sync Flow

```
┌─────────────────────────────────────────────────────────┐
│  Frontend                                               │
│  - Admin thêm/sửa Product hoặc Policy                  │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│  Backend (Node.js)                                      │
│  - Save to PostgreSQL                                   │
│  - Call ChatbotSyncService.syncProducts(storeId)       │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼ POST /webhook/sync
┌─────────────────────────────────────────────────────────┐
│  Chatbot API (Python FastAPI)                           │
│  - Receive webhook                                      │
│  - Run sync script: sync_products.py --store-id xxx    │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│  ChromaDB Vector Store                                  │
│  - Update embeddings for storeId                        │
│  - Ready for chat queries                               │
└─────────────────────────────────────────────────────────┘
```

---

## 🐛 Troubleshooting

### Chatbot không trả về sản phẩm mới

```bash
# 1. Check xem product đã có trong DB chưa
psql $DATABASE_URL -c "SELECT * FROM \"Product\" WHERE \"storeId\" = 'bk-smart-home';"

# 2. Manually sync lại
python scripts/sync_products.py --store-id bk-smart-home

# 3. Check logs chatbot
# Xem terminal đang chạy uvicorn
```

### Webhook không hoạt động

```bash
# 1. Check CHATBOT_API_URL trong backend/.env
cat backend/.env | grep CHATBOT

# 2. Test webhook manually
curl -X POST http://localhost:8000/webhook/sync \
  -H "Content-Type: application/json" \
  -d '{
    "action": "update",
    "entityType": "product",
    "storeId": "bk-smart-home"
  }'
```

### Policy không được chatbot học

```bash
# 1. Check policy collection trong ChromaDB
python -c "
from langchain_community.vectorstores import Chroma
from langchain_openai import OpenAIEmbeddings
db = Chroma(persist_directory='vector_store', collection_name='shop_policies', embedding_function=OpenAIEmbeddings())
print(db._collection.count())
"

# 2. Sync lại policies
python scripts/sync_policies.py --store-id bk-smart-home
```

---

## 📈 Next Steps

- [ ] Setup cron job để định kỳ full-sync (tùy chọn)
- [ ] Add authentication cho webhook endpoint
- [ ] Monitor chatbot performance (response time, accuracy)
- [ ] Thêm UI admin để quản lý policies
- [ ] Support PDF parsing tốt hơn cho policies phức tạp

---

## 📞 Support

Có vấn đề? Kiểm tra:
1. Logs của chatbot API (terminal uvicorn)
2. Logs của backend (terminal npm run dev)
3. Database xem data có đúng không

**Các câu lệnh hữu ích:**

```bash
# Check chatbot health
curl http://localhost:8000/health

# Check backend health
curl http://localhost:3000/health

# List all stores
psql $DATABASE_URL -c "SELECT id, name, slug FROM \"Store\";"

# Count products per store
psql $DATABASE_URL -c "SELECT \"storeId\", COUNT(*) FROM \"Product\" GROUP BY \"storeId\";"
```

---

✅ **Implementation Complete!** Chatbot giờ đã hỗ trợ multi-store với auto-sync realtime.
