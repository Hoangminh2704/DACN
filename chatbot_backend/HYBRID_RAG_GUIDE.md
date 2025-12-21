# 🔄 Hybrid RAG - Data Classification Guide

## 📊 Phân loại dữ liệu

### Data TĨNH (Static) → Vector Store

Dữ liệu ít thay đổi, mang tính kiến thức:

✅ **Mô tả sản phẩm dài**
- Thông số kỹ thuật chi tiết
- Chất liệu, thiết kế
- Hướng dẫn sử dụng, bảo quản
- Công dụng, tính năng nổi bật

✅ **Nội dung chính sách (PDFs)**
- Chính sách đổi trả
- Điều khoản bảo hành
- Hướng dẫn vận chuyển
- Chính sách thanh toán
- Chính sách bảo mật

### Data ĐỘNG (Dynamic) → Realtime Database

Dữ liệu cần chính xác theo thời điểm:

⚡ **Giá cả**
- Giá hiện tại (price)
- Giá cũ (oldPrice)
- % Discount
- Khuyến mãi đang áp dụng

⚡ **Tồn kho**
- Số lượng còn (quantity)
- Tình trạng (stockStatus)
- Availability theo variant (size, color)

⚡ **Thông tin biến động**
- Đánh giá mới nhất
- Lượt xem, lượt mua
- Sản phẩm đang hot

## 🔧 Implementation

### 1. Vector Store Indexing

Chỉ index **DATA TĨNH**:

```python
# services/vector_service.py - index_product()

# ✅ Index những field này:
text_parts = [
    f"Sản phẩm: {productName}",
    f"Danh mục: {category}",
    f"Mô tả: {description}",  # Static description
    f"Chất liệu: {material}",
    f"Thông số: {specs}"
]

# ❌ KHÔNG index những field này:
# - price (sẽ lỗi thời)
# - quantity (thay đổi liên tục)
# - stockStatus (real-time)
# - discount (tạm thời)
```

### 2. Realtime Service

Query **DATA ĐỘNG** trực tiếp từ DB:

```python
# services/realtime_service.py

def get_product_dynamic_data(merchant_id, product_id):
    """Query REALTIME từ PostgreSQL"""
    query = """
        SELECT 
            price,
            oldPrice,
            quantity,
            stockStatus,
            variants
        FROM Product
        WHERE storeId = %s AND id = %s
    """
    # Return fresh data
```

### 3. Hybrid Tools

Combine cả hai nguồn dữ liệu:

```python
# tools/hybrid_search.py

@tool
def hybrid_product_search(query, merchant_id):
    # Step 1: Vector search (static data)
    vector_results = vector_service.similarity_search_by_store(...)
    
    # Step 2: Get dynamic data từ DB
    for product in vector_results:
        dynamic_data = realtime_service.get_product_dynamic_data(...)
        
        # Combine
        result = {
            "description": vector_result.content,  # Static
            "price": dynamic_data.price,           # Dynamic
            "stock": dynamic_data.quantity         # Dynamic
        }
```

## 🤖 Agent Response Rules

### Rule 1: Câu hỏi về GIÁ/STOCK

```python
User: "iPhone 15 giá bao nhiêu?"

# ✅ ĐÚNG:
Agent calls: hybrid_product_search("iPhone 15")
→ Vector tìm product (static data)
→ DB lấy giá realtime
→ Trả lời: "iPhone 15 - 22.990.000đ (còn 15 cái)"

# ❌ SAI:
Agent lấy giá từ vector metadata (stale data)
→ Trả lời giá cũ đã lỗi thời
```

### Rule 2: Câu hỏi về MÔ TẢ/SPECS

```python
User: "iPhone 15 có những tính năng gì?"

# ✅ ĐÚNG:
Agent calls: hybrid_product_search("iPhone 15")
→ Vector trả về static description
→ "Camera 48MP, chip A16, pin 3349mAh..."

# Static data OK vì ít thay đổi
```

### Rule 3: Câu hỏi về CHÍNH SÁCH

```python
User: "Chính sách đổi trả thế nào?"

# ✅ ĐÚNG:
Agent calls: search_policy("đổi trả")
→ Vector store (policy PDF)
→ "Đổi trả trong 7 ngày..."

# Static data OK vì policy ít thay đổi
```

## 🔄 Sync Strategy

### Khi CRUD Product

```typescript
// backend/src/controllers/ProductController.ts

async updateProduct(req, res) {
  // 1. Update database
  const product = await prisma.product.update({
    data: {
      price: newPrice,        // Dynamic
      description: newDesc    // Static
    }
  });
  
  // 2. Sync STATIC data to vector store
  await fetch('http://localhost:8000/api/v2/sync', {
    body: JSON.stringify({
      merchant_id: storeId,
      action: 'update',
      data: {
        productName: product.productName,  // Static
        description: product.description,  // Static
        // ❌ KHÔNG gửi price, quantity (dynamic)
      }
    })
  });
  
  // 3. Dynamic data tự động fresh từ DB
  // Không cần sync vì query realtime
}
```

### Khi Update Policy PDF

```typescript
async updatePolicy(req, res) {
  // 1. Update PDF file
  const newFilePath = await replaceFile(req.file);
  
  // 2. Re-index PDF
  await fetch('http://localhost:8000/api/v2/sync', {
    body: JSON.stringify({
      merchant_id: storeId,
      source_type: 'POLICY_PDF',
      action: 'update',
      data: {
        file_path: newFilePath,
        policy_type: 'return',
        title: 'Chính sách đổi trả'
      }
    })
  });
}
```

## ⚠️ Common Mistakes

### ❌ Mistake 1: Lấy giá từ vector store

```python
# SAI:
metadata = vector_result.metadata
price = metadata['price']  # Stale data!
```

```python
# ĐÚNG:
product_id = metadata['source_id']
dynamic = realtime_service.get_product_dynamic_data(merchant_id, product_id)
price = dynamic['price']  # Fresh data!
```

### ❌ Mistake 2: Index dynamic data vào vector

```python
# SAI:
metadata = {
    "price": 10000000,        # Sẽ lỗi thời
    "quantity": 50,           # Thay đổi liên tục
    "stockStatus": "IN_STOCK" # Không chính xác
}
```

```python
# ĐÚNG:
metadata = {
    "product_name": "iPhone 15",  # Static
    "category": "Điện thoại",     # Static
    # NO price, quantity, stock
}
```

### ❌ Mistake 3: Không sync khi update description

```python
# SAI:
await prisma.product.update({
    data: { description: newDescription }
});
// Không sync → Vector store có data cũ
```

```python
# ĐÚNG:
await prisma.product.update({
    data: { description: newDescription }
});
// Sync static data
await syncToVectorStore({ description: newDescription });
```

## 📈 Performance Benefits

### Tại sao Hybrid RAG tốt hơn?

1. **Chính xác hơn**
   - Giá/stock luôn đúng (realtime)
   - Không bị lỗi thời

2. **Performance tốt hơn**
   - Vector store nhỏ hơn (chỉ static)
   - DB query nhanh (indexed fields)
   - Giảm re-index frequency

3. **Cost hiệu quả**
   - Ít embeddings hơn (static data ít thay đổi)
   - Không phải re-embed khi update giá

4. **User experience tốt**
   - Không bao giờ báo giá sai
   - Stock status chính xác
   - Tin cậy hơn

## 🎯 Best Practices

1. **Always query dynamic data realtime**
   - Price, stock, variants → DB
   - Never trust vector metadata for these

2. **Sync static data khi cần**
   - Description thay đổi → Re-index
   - Specs update → Re-index
   - Price thay đổi → NO re-index

3. **Clear separation trong code**
   - `vector_service`: Static content only
   - `realtime_service`: Dynamic data only
   - `hybrid_tools`: Combine both

4. **Monitor staleness**
   - Check updatedAt timestamps
   - Alert nếu vector data quá cũ
   - Periodic full re-index (weekly)

## 📝 Checklist

Khi implement feature mới:

- [ ] Xác định field nào là static, dynamic
- [ ] Static → Index vào vector store
- [ ] Dynamic → Query từ DB
- [ ] Tools combine cả hai nguồn
- [ ] Sync trigger đúng thời điểm
- [ ] Test với data thực tế
- [ ] Verify không có stale data issues
