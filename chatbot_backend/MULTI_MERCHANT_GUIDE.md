# Multi-Merchant Chatbot System

## 📋 Tổng quan

Hệ thống chatbot multi-merchant với isolation hoàn toàn giữa các merchants. Mỗi merchant có:
- Vector store riêng biệt (namespace/filter theo merchant_id)
- Dữ liệu sản phẩm từ database
- Policy PDFs riêng
- Chat history riêng

## 🏗️ Kiến trúc

### 1. Data Models

```python
# Merchant/Store - Từ database chính
- id: UUID
- name: String
- products: Relation[]
- policies: Relation[]

# Product - Từ database chính
- id: Int
- storeId: String (Foreign Key)
- productName: String
- category: String
- price: Float
- description: String
- ...

# PolicyDocument - Metadata cho PDFs
- id: String
- merchant_id: String (Foreign Key)
- policy_type: String (return, warranty, shipping, ...)
- title: String
- file_name: String
- file_path: String
- checksum: String (MD5/SHA256)
- version: Int
- status: IndexStatus
- created_at: DateTime
- updated_at: DateTime
```

### 2. Vector Store Structure

```
vector_store/
├── products/           # Collection cho products
│   └── vectors với metadata:
│       - merchant_id: String (REQUIRED for filtering)
│       - source_type: "PRODUCT"
│       - source_id: String (product_id)
│       - product_name: String
│       - category: String
│       - updated_at: ISO timestamp
│
└── shop_policies/      # Collection cho policies
    └── vectors với metadata:
        - merchant_id: String (REQUIRED for filtering)
        - source_type: "POLICY_PDF"
        - source_id: String (policy_id)
        - policy_type: String
        - chunk_index: Int
        - updated_at: ISO timestamp
```

### 3. Sync Workflow

```
┌─────────────────────┐
│   Database CRUD     │
│  (Product/Policy)   │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  POST /api/v2/sync  │
│   (Webhook/API)     │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   Sync Service      │
│  - Create job       │
│  - Process async    │
└──────────┬──────────┘
           │
           ▼
    ┌──────┴──────┐
    │             │
    ▼             ▼
┌──────────┐  ┌──────────┐
│ Product  │  │  Policy  │
│ Indexing │  │ Indexing │
└────┬─────┘  └────┬─────┘
     │             │
     │    PDF      │
     │ Processing  │
     │  - Extract  │
     │  - Chunk    │
     │  - Embed    │
     │             │
     ▼             ▼
┌─────────────────────┐
│   Vector Store      │
│ (ChromaDB/Pinecone) │
└─────────────────────┘
```

## 🚀 Setup & Installation

### 1. Install dependencies

```bash
cd chatbot_backend
pip install -r requirements.txt
```

### 2. Environment variables

```bash
# .env file
OPENAI_API_KEY=sk-...
DATABASE_URL=postgresql://user:pass@host:5432/dbname
VECTOR_STORE_DIR=./vector_store
```

### 3. Initialize vector store

```bash
# Sync tất cả merchants
python scripts/sync_products_multi_merchant.py

# Hoặc sync một merchant cụ thể
python scripts/sync_products_multi_merchant.py --merchant merchant_id_123
```

### 4. Start API server

```bash
uvicorn api:app --reload --port 8000
```

## 📡 API Endpoints

### V2 API (Multi-Merchant)

#### 1. Chat với merchant bot

```http
POST /api/v2/chat
Content-Type: application/json

{
  "merchant_id": "merchant_123",
  "message": "Cho tôi xem iPhone 15",
  "session_id": "session_abc"  // optional
}

Response:
{
  "answer": "Dạ, shop có iPhone 15 với giá...",
  "sources": [
    {
      "source_type": "PRODUCT",
      "source_id": "product_456",
      "product_name": "iPhone 15"
    }
  ],
  "merchant_id": "merchant_123"
}
```

#### 2. Sync dữ liệu (Webhook)

```http
POST /api/v2/sync
Content-Type: application/json

// Add/Update Product
{
  "merchant_id": "merchant_123",
  "source_type": "PRODUCT",
  "action": "update",
  "source_id": "product_456",
  "data": {
    "productName": "iPhone 15 Pro",
    "category": "Điện thoại",
    "price": 25000000,
    "description": "..."
  }
}

// Delete Product
{
  "merchant_id": "merchant_123",
  "source_type": "PRODUCT",
  "action": "delete",
  "source_id": "product_456"
}

// Add/Update Policy PDF
{
  "merchant_id": "merchant_123",
  "source_type": "POLICY_PDF",
  "action": "add",
  "source_id": "policy_789",
  "data": {
    "file_path": "/uploads/policies/return_policy.pdf",
    "policy_type": "return",
    "title": "Chính sách đổi trả"
  }
}

Response:
{
  "success": true,
  "message": "Sync job created: job_abc123",
  "job_id": "job_abc123"
}
```

#### 3. Check sync status

```http
GET /api/v2/sync/status/{job_id}

Response:
{
  "job_id": "job_abc123",
  "merchant_id": "merchant_123",
  "status": "COMPLETED",
  "started_at": "2025-12-20T10:00:00Z",
  "completed_at": "2025-12-20T10:00:05Z",
  "error_message": null
}
```

#### 4. Bulk sync merchant

```http
POST /api/v2/merchant/{merchant_id}/bulk-sync
Content-Type: application/json

{
  "products": [...],  // List of product data
  "policies": [...]   // List of policy data
}
```

#### 5. Search merchant data

```http
GET /api/v2/merchant/{merchant_id}/search?query=iPhone&source_type=PRODUCT&limit=10

Response:
{
  "merchant_id": "merchant_123",
  "query": "iPhone",
  "count": 5,
  "results": [
    {
      "content": "Sản phẩm: iPhone 15\nDanh mục: Điện thoại\n...",
      "metadata": {
        "merchant_id": "merchant_123",
        "source_type": "PRODUCT",
        "source_id": "product_456"
      }
    }
  ]
}
```

## 🔧 Integration với Backend

### 1. Khi CRUD Product

```typescript
// backend/src/controllers/ProductController.ts

async createProduct(req, res) {
  // 1. Create product in database
  const product = await prisma.product.create({
    data: { ... }
  });
  
  // 2. Trigger sync to chatbot
  await fetch('http://localhost:8000/api/v2/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      merchant_id: req.user.storeId,
      source_type: 'PRODUCT',
      action: 'add',
      source_id: product.id.toString(),
      data: {
        productName: product.productName,
        category: product.category,
        price: product.price,
        description: product.description
      }
    })
  });
  
  res.json(product);
}

async updateProduct(req, res) {
  // Update in DB
  const product = await prisma.product.update({ ... });
  
  // Sync to chatbot
  await fetch('http://localhost:8000/api/v2/sync', {
    method: 'POST',
    body: JSON.stringify({
      merchant_id: req.user.storeId,
      source_type: 'PRODUCT',
      action: 'update',
      source_id: product.id.toString(),
      data: { ... }
    })
  });
}

async deleteProduct(req, res) {
  // Delete from DB
  await prisma.product.delete({ where: { id } });
  
  // Sync to chatbot
  await fetch('http://localhost:8000/api/v2/sync', {
    method: 'POST',
    body: JSON.stringify({
      merchant_id: req.user.storeId,
      source_type: 'PRODUCT',
      action: 'delete',
      source_id: id.toString()
    })
  });
}
```

### 2. Khi CRUD Policy PDF

```typescript
// backend/src/controllers/PolicyController.ts

async uploadPolicy(req, res) {
  // 1. Save file
  const filePath = await saveFile(req.file);
  
  // 2. Create policy in database
  const policy = await prisma.shopPolicy.create({
    data: {
      storeId: req.user.storeId,
      policyType: req.body.policyType,
      title: req.body.title,
      pdfUrl: filePath
    }
  });
  
  // 3. Trigger sync to chatbot
  await fetch('http://localhost:8000/api/v2/sync', {
    method: 'POST',
    body: JSON.stringify({
      merchant_id: req.user.storeId,
      source_type: 'POLICY_PDF',
      action: 'add',
      source_id: policy.id,
      data: {
        file_path: filePath,
        policy_type: policy.policyType,
        title: policy.title
      }
    })
  });
}
```

## ✅ Quy tắc bảo mật

1. **Merchant Isolation**: Mọi query PHẢI filter theo `merchant_id`
2. **No Cross-Tenant**: Bot không bao giờ truy cập dữ liệu merchant khác
3. **Metadata Required**: Mọi vector PHẢI có `merchant_id` trong metadata
4. **Idempotent Indexing**: Chạy sync nhiều lần không gây duplicate
5. **Checksum Validation**: PDF changes được detect qua checksum

## 📊 Testing

```bash
# Test chat
curl -X POST http://localhost:8000/api/v2/chat \
  -H "Content-Type: application/json" \
  -d '{"merchant_id":"merchant_123","message":"Có iPhone không?"}'

# Test sync product
curl -X POST http://localhost:8000/api/v2/sync \
  -H "Content-Type: application/json" \
  -d '{
    "merchant_id":"merchant_123",
    "source_type":"PRODUCT",
    "action":"add",
    "source_id":"1",
    "data":{"productName":"Test Product","price":100000}
  }'

# Test search
curl "http://localhost:8000/api/v2/merchant/merchant_123/search?query=iPhone"
```

## 🐛 Troubleshooting

### Vector store empty?
```bash
# Re-sync tất cả products
python scripts/sync_products_multi_merchant.py
```

### Bot trả lời sai merchant?
- Check metadata trong vector có đúng `merchant_id`
- Check query có filter đúng không
- Check agent được tạo với đúng merchant_id

### PDF không được index?
- Check file_path tồn tại
- Check PyPDF2 đã cài
- Check logs trong sync_service

## 📝 TODO

- [ ] Add policy document table trong database
- [ ] Implement retry logic cho failed jobs
- [ ] Add monitoring/logging
- [ ] Add rate limiting
- [ ] Optimize chunking strategy
- [ ] Add support for more file types (Word, Excel)
