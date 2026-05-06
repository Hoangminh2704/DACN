"""
Script đồng bộ Products từ PostgreSQL vào ChromaDB với metadata storeId
Chạy: python scripts/sync_products.py
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

import json
import re
import psycopg2
from langchain_openai import OpenAIEmbeddings
from langchain_chroma import Chroma
from config.settings import settings

def sync_products(store_id: str = None):
    """
    Đồng bộ products từ PostgreSQL vào ChromaDB
    
    Args:
        store_id: Nếu có, chỉ sync products của shop này. Nếu None, sync tất cả.
    """
    print("🔄 Bắt đầu sync products...")
    
    # Kết nối PostgreSQL
    db_url = settings.DIRECT_URL or settings.DATABASE_URL
    cleaned_url = re.sub(r'\?.*$', '', db_url)
    conn = psycopg2.connect(cleaned_url)
    cursor = conn.cursor()
    
    # Query products
    if store_id:
        query = """
            SELECT id, "storeId", "productName", price, category, 
                   description, "imageUrl", "ratingRate", "ratingCount",
                   attributes, variants
            FROM "Product"
            WHERE "storeId" = %s
        """
        cursor.execute(query, (store_id,))
        print(f"📦 Sync products của shop: {store_id}")
    else:
        query = """
            SELECT id, "storeId", "productName", price, category, 
                   description, "imageUrl", "ratingRate", "ratingCount",
                   attributes, variants
            FROM "Product"
        """
        cursor.execute(query)
        print("📦 Sync tất cả products")
    
    products = cursor.fetchall()
    
    if not products:
        print("⚠️  Không có products nào để sync")
        conn.close()
        return
    
    # Khởi tạo Embeddings và ChromaDB
    embeddings = OpenAIEmbeddings()
    vector_db = Chroma(
        persist_directory=settings.VECTOR_STORE_DIR,
        embedding_function=embeddings,
        collection_name="products"  # Collection name
    )
    
    # Xóa products cũ của shop này (nếu có store_id)
    if store_id:
        try:
            # ChromaDB delete by filter
            vector_db._collection.delete(
                where={"merchant_id": store_id}
            )
            print(f"🗑️  Đã xóa products cũ của shop {store_id}")
        except Exception as e:
            print(f"⚠️  Lỗi khi xóa: {e}")
    
    # Chuẩn bị documents và metadata
    documents = []
    metadatas = []
    ids = []
    
    for row in products:
        product_id, store_id_val, name, price, cat, desc, img, rate, count, attrs, variants = row
        
        # Xử lý attributes và variants (JSON)
        attrs_text = ""
        if attrs:
            try:
                attrs_dict = json.loads(attrs) if isinstance(attrs, str) else attrs
                # Extract key features
                if isinstance(attrs_dict, dict):
                    attrs_text = " ".join([f"{k}: {v}" for k, v in attrs_dict.items() if v])
            except:
                pass
        
        variants_text = ""
        if variants:
            try:
                variants_list = json.loads(variants) if isinstance(variants, str) else variants
                if isinstance(variants_list, list):
                    variants_text = " ".join([str(v) for v in variants_list])
            except:
                pass
        
        # Document text - Mô tả chi tiết để embedding
        doc_text = f"""
Sản phẩm: {name}
Danh mục: {cat or 'N/A'}
Giá: {price:,.0f} VND
Mô tả: {desc or 'N/A'}
{attrs_text}
{variants_text}
        """.strip()
        
        documents.append(doc_text)
        metadatas.append({
            "id": str(product_id),
            "merchant_id": store_id_val,  # ◄─── QUAN TRỌNG: Filter theo shop
            "productName": name or "",
            "price": float(price) if price else 0.0,
            "category": cat or "",
            "imageUrl": img or "",
            "rating": float(rate) if rate else 0.0,
        })
        ids.append(f"product_{product_id}")
    
    # Add vào ChromaDB theo batch để tránh giới hạn token
    batch_size = 25
    print(f"📤 Đang upload {len(documents)} products vào vector store (batch_size={batch_size})...")
    for start in range(0, len(documents), batch_size):
        end = start + batch_size
        vector_db.add_texts(
            texts=documents[start:end],
            metadatas=metadatas[start:end],
            ids=ids[start:end]
        )
        print(f"✅ Uploaded {min(end, len(documents))}/{len(documents)} products")
    
    print(f"✅ Sync thành công {len(documents)} products!")
    conn.close()

def main():
    """Main function"""
    import argparse
    parser = argparse.ArgumentParser(description="Sync products to ChromaDB")
    parser.add_argument("--store-id", type=str, help="Store ID to sync (optional)")
    args = parser.parse_args()
    
    sync_products(store_id=args.store_id)

if __name__ == "__main__":
    main()
