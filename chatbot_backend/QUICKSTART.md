# 🚀 Quick Start - Multi-Merchant Chatbot (Hybrid RAG)

## 🔄 Hybrid RAG Architecture

Hệ thống phân tách data thành 2 loại:
- **Static data** (mô tả, specs, policies) → Vector store
- **Dynamic data** (giá, stock, variants) → Realtime DB query

Xem chi tiết: [HYBRID_RAG_GUIDE.md](HYBRID_RAG_GUIDE.md)

## 1. Cài đặt dependencies

```bash
cd chatbot_backend
pip install -r requirements.txt
```

## 2. Cấu hình environment

Tạo file `.env`:

```bash
OPENAI_API_KEY=sk-your-openai-key
DATABASE_URL=postgresql://user:password@localhost:5432/database
VECTOR_STORE_DIR=./vector_store
RETRIEVER_K=5
```

## 3. Sync dữ liệu ban đầu

### Option A: Sync tất cả merchants

```bash
python scripts/sync_products_multi_merchant.py
```

### Option B: Sync một merchant cụ thể

```bash
python scripts/sync_products_multi_merchant.py --merchant merchant_id_123
```

## 4. Start server

```bash
uvicorn api:app --reload --port 8000
```

Server sẽ chạy tại: `http://localhost:8000`

## 5. Test APIs

### Test bằng script

```bash
python scripts/test_multi_merchant.py
```

### Test bằng curl

```bash
# 1. Sync product
curl -X POST http://localhost:8000/api/v2/sync \
  -H "Content-Type: application/json" \
  -d '{
    "merchant_id": "merchant_123",
    "source_type": "PRODUCT",
    "action": "add",
    "source_id": "1",
    "data": {
      "productName": "iPhone 15",
      "category": "Điện thoại",
      "price": 25000000,
      "description": "iPhone 15 mới nhất"
    }
  }'

# 2. Chat
curl -X POST http://localhost:8000/api/v2/chat \
  -H "Content-Type: application/json" \
  -d '{
    "merchant_id": "merchant_123",
    "message": "Có iPhone 15 không?"
  }'

# 3. Search
curl "http://localhost:8000/api/v2/merchant/merchant_123/search?query=iPhone&limit=5"
```

## 6. Integration với Backend

### Trong ProductController.ts

```typescript
// Sau khi create/update/delete product
const syncResponse = await fetch('http://localhost:8000/api/v2/sync', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    merchant_id: storeId,
    source_type: 'PRODUCT',
    action: 'add', // hoặc 'update', 'delete'
    source_id: productId.toString(),
    data: {
      productName: product.productName,
      category: product.category,
      price: product.price,
      description: product.description
    }
  })
});
```

## 7. View API docs

Mở browser: `http://localhost:8000/docs`

FastAPI tự động generate Swagger UI để test APIs.

## 📝 Notes

- **Merchant Isolation**: Mọi query đều filter theo `merchant_id`
- **Auto Sync**: Khi CRUD product/policy, phải call `/api/v2/sync`
- **Idempotent**: Chạy sync nhiều lần không bị duplicate
- **Async Jobs**: Sync chạy background, check status qua `/api/v2/sync/status/{job_id}`

## 🐛 Troubleshooting

### Lỗi kết nối database

```bash
# Check DATABASE_URL trong .env
# Đảm bảo PostgreSQL đang chạy
psql -U user -d database -h localhost -p 5432
```

### Vector store trống

```bash
# Re-sync lại toàn bộ
python scripts/sync_products_multi_merchant.py
```

### Bot không trả lời đúng

- Check merchant_id có đúng không
- Check vector store có dữ liệu không: `/api/v2/merchant/{id}/search`
- Check logs trong terminal server

## 📚 Documentation

Xem chi tiết tại: [MULTI_MERCHANT_GUIDE.md](MULTI_MERCHANT_GUIDE.md)
