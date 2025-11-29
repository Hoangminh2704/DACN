import os
import re
import shutil
from typing import List

from dotenv import load_dotenv
from langchain_community.vectorstores import Chroma
from langchain_openai import OpenAIEmbeddings
from langchain.schema import Document
print("--- ĐANG KIỂM TRA MÔI TRƯỜNG ---")
load_status = load_dotenv() # Thử load file .env
print(f"1. Trạng thái load .env: {load_status} (True = Tìm thấy file, False = Không thấy)")

url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

print(f"2. SUPABASE_URL: {url}")
if key:
    print(f"3. SUPABASE_KEY: Đã tìm thấy (Độ dài: {len(key)} ký tự)")
    print(f"   -> 5 ký tự đầu: {key[:5]}...") # In thử 5 ký tự đầu để check
else:
    print("3. SUPABASE_KEY: ❌ KHÔNG TÌM THẤY (None)")
print("----------------------------------")
# Xử lý import pypdf an toàn
try:
    from pypdf import PdfReader
except ImportError:
    try:
        from PyPDF2 import PdfReader
    except ImportError:
        print("ERROR: Không tìm thấy pypdf hoặc PyPDF2!")
        print("Chạy: pip install pypdf")
        exit(1)

from supabase import create_client, Client

# --- CÀI ĐẶT ---
load_dotenv()

if os.getenv("OPENAI_API_KEY") is None:
    print("Lỗi: OPENAI_API_KEY không được tìm thấy.")
    exit()

# Cấu hình Supabase
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_ANON_KEY")
SUPABASE_PRODUCTS_TABLE = os.getenv("SUPABASE_PRODUCTS_TABLE", "Product") # Mặc định là Product nếu không set

if not SUPABASE_URL or not SUPABASE_KEY:
    print("Lỗi: Thiếu biến môi trường SUPABASE_URL hoặc SUPABASE_KEY.")
    exit()

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# Đường dẫn
vector_store_dir = "vector_store"
pdf_policy_path = "data/chinh_sach_doi_tra_hang_hoa.pdf"
policy_collection_name = "policy_returns"

# Chunking config
CHUNK_SIZE = 1000
CHUNK_OVERLAP = 200

# ========================================
# 1. XỬ LÝ SẢN PHẨM TỪ SUPABASE
# ========================================

def fetch_products_from_supabase() -> list:
    print(f"\n1. Đang lấy dữ liệu từ Supabase (bảng: {SUPABASE_PRODUCTS_TABLE})...")
    try:
        # Lấy hết dữ liệu (Supabase mặc định limit 1000, nếu nhiều hơn cần phân trang)
        response = supabase.table(SUPABASE_PRODUCTS_TABLE).select("*").execute()
        rows = response.data or []
        print(f"   → Lấy được {len(rows)} sản phẩm.")
        return rows
    except Exception as e:
        print(f"❌ Lỗi lấy dữ liệu Supabase: {e}")
        return []

def build_product_documents(rows: list) -> List[Document]:
    documents = []
    
    # Từ điển đồng nghĩa để search thông minh hơn
    synonyms_map = {
        "laptop": "máy tính xách tay notebook pc computer",
        "điện thoại": "smartphone dế mobile phone",
        "tai nghe": "headphone earphone",
        "chuột": "mouse",
        "phím": "keyboard bàn phím",
    }

    for row in rows:
        # Lấy dữ liệu an toàn (tránh lỗi None)
        name = (row.get("productName") or row.get("name") or "").strip()
        if not name: continue

        desc = (row.get("description") or "").strip()
        brand = (row.get("brand") or "").strip()
        category = (row.get("category") or row.get("productType") or "").strip()
        price = row.get("price") or 0
        sku = (row.get("sku") or "").strip()
        stock = row.get("stock") or row.get("quantity") or 0

        # Xử lý từ đồng nghĩa
        category_norm = category.lower()
        synonyms_text = ""
        for key, val in synonyms_map.items():
            if key in category_norm:
                synonyms_text += " " + val

        # Tạo nội dung để Vector Search đọc (Content)
        # Đưa các từ khóa quan trọng lên đầu
        content_parts = [
            f"Sản phẩm: {name}",
            f"Hãng: {brand}",
            f"Loại: {category} {synonyms_text}",
            f"Giá: {price}",
            f"Mô tả: {desc[:500]}" # Cắt ngắn mô tả để đỡ tốn token
        ]
        page_content = "\n".join(content_parts)

        # Xử lý giá tiền cho metadata (để lọc sau này)
        try:
            price_int = int(price)
        except:
            price_int = 0

        # Metadata (Dữ liệu đi kèm để lọc)
        metadata = {
            "id": row.get("id"),
            "name": name,
            "brand": brand.lower() if brand else None,
            "category": category.lower() if category else None,
            "price": price_int,
            "stock": int(stock),
            "source": "supabase",
            "type": "product"
        }

        documents.append(Document(page_content=page_content, metadata=metadata))

    return documents

def rebuild_product_vector_store():
    # 1. Xóa cũ
    if os.path.exists(vector_store_dir):
        print(f"2. Xóa thư mục vector cũ: {vector_store_dir}")
        shutil.rmtree(vector_store_dir)

    # 2. Lấy data mới
    rows = fetch_products_from_supabase()
    if not rows:
        print("⚠ Không có dữ liệu để xử lý.")
        return

    # 3. Tạo docs
    docs = build_product_documents(rows)
    print(f"3. Đã tạo {len(docs)} documents từ sản phẩm.")

    # 4. Lưu vào Chroma
    print("4. Đang nạp vào Vector DB (OpenAI Embeddings)...")
    embeddings = OpenAIEmbeddings()
    
    # Batch processing để tránh lỗi quá tải
    batch_size = 50
    db = Chroma(embedding_function=embeddings, persist_directory=vector_store_dir)
    
    for i in range(0, len(docs), batch_size):
        batch = docs[i : i + batch_size]
        print(f"   → Đang xử lý batch {i // batch_size + 1}...")
        db.add_documents(batch)
    
    print("✓ HOÀN TẤT XỬ LÝ SẢN PHẨM!")

# ========================================
# 2. XỬ LÝ PDF CHÍNH SÁCH
# ========================================

from langchain.text_splitter import RecursiveCharacterTextSplitter

def process_policy_pdf():
    if not os.path.exists(pdf_policy_path):
        print(f"⚠ Không tìm thấy file PDF: {pdf_policy_path}")
        return

    print(f"\n5. Đang xử lý file chính sách: {pdf_policy_path}")
    
    # Đọc PDF
    reader = PdfReader(pdf_policy_path)
    text = ""
    for page in reader.pages:
        text += page.extract_text() + "\n"
    
    # Cắt nhỏ thông minh
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
        separators=["\n\n", "\n", ".", " "]
    )
    
    docs = splitter.create_documents(
        texts=[text],
        metadatas=[{"source": "policy_pdf", "type": "policy"}]
    )
    print(f"   → Đã chia thành {len(docs)} chunks chính sách.")

    # Lưu vào Collection riêng
    embeddings = OpenAIEmbeddings()
    db = Chroma.from_documents(
        documents=docs,
        embedding=embeddings,
        persist_directory=vector_store_dir,
        collection_name=policy_collection_name
    )
    print("✓ HOÀN TẤT XỬ LÝ CHÍNH SÁCH!")

# ========================================
# MAIN
# ========================================
if __name__ == "__main__":
    print("=== BẮT ĐẦU QUÁ TRÌNH NẠP DỮ LIỆU ===")

    # 1. BỎ COMMENT DÒNG NÀY ĐỂ CHẠY NẠP SẢN PHẨM
    rebuild_product_vector_store()

    # 2. Xử lý chính sách
    process_policy_pdf()

    print("\n=== TẤT CẢ HOÀN TẤT ===")