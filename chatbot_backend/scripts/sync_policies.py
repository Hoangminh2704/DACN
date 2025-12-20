"""
Script đồng bộ Shop Policies từ PostgreSQL vào ChromaDB
Chạy: python scripts/sync_policies.py
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

import psycopg2
from langchain_openai import OpenAIEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_community.document_loaders import PyPDFLoader
from config.settings import settings
import tempfile
import requests

def sync_policies(store_id: str = None):
    """
    Đồng bộ shop policies từ PostgreSQL vào ChromaDB
    
    Args:
        store_id: Nếu có, chỉ sync policies của shop này. Nếu None, sync tất cả.
    """
    print("🔄 Bắt đầu sync policies...")
    
    # Kết nối PostgreSQL
    conn = psycopg2.connect(settings.DATABASE_URL)
    cursor = conn.cursor()
    
    # Query policies
    if store_id:
        query = """
            SELECT id, "storeId", "policyType", title, content, "pdfUrl"
            FROM "ShopPolicy"
            WHERE "isActive" = true AND "storeId" = %s
        """
        cursor.execute(query, (store_id,))
        print(f"📄 Sync policies của shop: {store_id}")
    else:
        query = """
            SELECT id, "storeId", "policyType", title, content, "pdfUrl"
            FROM "ShopPolicy"
            WHERE "isActive" = true
        """
        cursor.execute(query)
        print("📄 Sync tất cả policies")
    
    policies = cursor.fetchall()
    
    if not policies:
        print("⚠️  Không có policies nào để sync")
        conn.close()
        return
    
    # Khởi tạo Embeddings và ChromaDB
    embeddings = OpenAIEmbeddings()
    policy_db = Chroma(
        persist_directory=settings.VECTOR_STORE_DIR,
        embedding_function=embeddings,
        collection_name="shop_policies"  # Collection riêng cho policies
    )
    
    # Xóa policies cũ của shop này (nếu có store_id)
    if store_id:
        try:
            policy_db._collection.delete(
                where={"storeId": store_id}
            )
            print(f"🗑️  Đã xóa policies cũ của shop {store_id}")
        except Exception as e:
            print(f"⚠️  Lỗi khi xóa: {e}")
    
    # Chuẩn bị documents và metadata
    documents = []
    metadatas = []
    ids = []
    
    for row in policies:
        policy_id, store_id_val, policy_type, title, content, pdf_url = row
        
        # Nếu có content (text) - ưu tiên dùng content
        if content:
            doc_text = f"""
Chính sách: {title}
Loại: {policy_type}

Nội dung:
{content}
            """.strip()
            
            documents.append(doc_text)
            metadatas.append({
                "id": policy_id,
                "storeId": store_id_val,  # ◄─── QUAN TRỌNG
                "policyType": policy_type,
                "title": title,
                "source": "text"
            })
            ids.append(f"policy_{policy_id}")
        
        # Nếu có PDF URL - parse PDF
        elif pdf_url:
            try:
                print(f"📥 Đang tải PDF: {pdf_url}")
                # Download PDF vào temp file
                response = requests.get(pdf_url)
                with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp_file:
                    tmp_file.write(response.content)
                    tmp_path = tmp_file.name
                
                # Load PDF bằng LangChain
                loader = PyPDFLoader(tmp_path)
                pdf_docs = loader.load()
                
                # Merge all pages
                pdf_content = "\n\n".join([doc.page_content for doc in pdf_docs])
                
                doc_text = f"""
Chính sách: {title}
Loại: {policy_type}

Nội dung từ PDF:
{pdf_content}
                """.strip()
                
                documents.append(doc_text)
                metadatas.append({
                    "id": policy_id,
                    "storeId": store_id_val,
                    "policyType": policy_type,
                    "title": title,
                    "source": "pdf"
                })
                ids.append(f"policy_{policy_id}")
                
                # Cleanup
                os.unlink(tmp_path)
                print(f"✅ Parse PDF thành công")
            
            except Exception as e:
                print(f"❌ Lỗi khi parse PDF: {e}")
                continue
    
    if not documents:
        print("⚠️  Không có document nào để sync")
        conn.close()
        return
    
    # Add vào ChromaDB
    print(f"📤 Đang upload {len(documents)} policies vào vector store...")
    policy_db.add_texts(
        texts=documents,
        metadatas=metadatas,
        ids=ids
    )
    
    print(f"✅ Sync thành công {len(documents)} policies!")
    conn.close()

def main():
    """Main function"""
    import argparse
    parser = argparse.ArgumentParser(description="Sync shop policies to ChromaDB")
    parser.add_argument("--store-id", type=str, help="Store ID to sync (optional)")
    args = parser.parse_args()
    
    sync_policies(store_id=args.store_id)

if __name__ == "__main__":
    main()
