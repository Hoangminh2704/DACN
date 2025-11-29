import os
import re
import shutil
from typing import List

from dotenv import load_dotenv
from langchain_community.vectorstores import Chroma
from langchain_openai import OpenAIEmbeddings
from langchain.schema import Document
from pypdf import PdfReader
from supabase import create_client, Client

# --- CÀI ĐẶT ---
load_dotenv()  # Tải API key từ file .env

# Kiểm tra xem API key đã được tải chưa
if os.getenv("OPENAI_API_KEY") is None:
    print("Lỗi: OPENAI_API_KEY không được tìm thấy.")
    print("Hãy chắc chắn bạn đã tạo file .env và đặt key vào đó.")
    exit()

# Cấu hình Supabase
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_ANON_KEY")
SUPABASE_PRODUCTS_TABLE = os.getenv("SUPABASE_PRODUCTS_TABLE", "Product")

if not SUPABASE_URL or not SUPABASE_KEY:
    print("Lỗi: Thiếu biến môi trường SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY / SUPABASE_ANON_KEY.")
    print("Hãy cấu hình Supabase trong file .env trước khi chạy.")
    exit()

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# Đường dẫn thư mục lưu trữ Vector Store & file PDF
vector_store_dir = "vector_store"  # Tên thư mục để lưu "bộ nhớ"
pdf_policy_path = "data/chinh_sach_doi_tra_hang_hoa.pdf"
policy_collection_name = "policy_returns"

# Chunking config cho PDF
CHUNK_SIZE = 1000  # Tăng lên để giảm số chunk
CHUNK_OVERLAP = 100  # Giảm overlap để tránh tính toán nhiều

print("Đang bắt đầu quá trình xử lý dữ liệu...")


# ========================================
# XỬ LÝ SẢN PHẨM TỪ SUPABASE -> VECTOR STORE
# ========================================

def fetch_products_from_supabase() -> list:
    """Lấy toàn bộ dữ liệu sản phẩm từ Supabase."""
    print(f"\nĐang lấy dữ liệu sản phẩm từ Supabase (bảng: {SUPABASE_PRODUCTS_TABLE})...")
    try:
        response = supabase.table(SUPABASE_PRODUCTS_TABLE).select("*").execute()
        rows = response.data or []
        print(f"→ Lấy được {len(rows)} dòng dữ liệu từ Supabase.")
        return rows
    except Exception as e:
        print("Lỗi khi lấy dữ liệu từ Supabase:", e)
        return []


def build_product_documents(rows: list) -> List[Document]:
    """
    Chuyển từng dòng dữ liệu sản phẩm thành Document cho LangChain.
    Format tối ưu cho semantic search: thông tin quan trọng lên đầu, thêm từ khóa liên quan.
    """
    documents: List[Document] = []

    for row in rows:
        # Ưu tiên các tên cột phổ biến, fallback nếu không có
        name = (row.get("productName") or row.get("name") or row.get("title") or "").strip()
        description = (
            row.get("description")
            or row.get("shortDescription")
            or row.get("detail")
            or ""
        ).strip()
        brand = (row.get("brand") or row.get("manufacturer") or "").strip()
        category = (row.get("category") or row.get("categoryName") or "").strip()
        price = row.get("price") or row.get("salePrice") or row.get("finalPrice") or ""
        sku = (row.get("sku") or row.get("productCode") or row.get("code") or "").strip()
        
        # Lấy thêm các trường có thể có (tùy schema của bạn)
        stock = row.get("stock") or row.get("quantity") or row.get("inventory") or None
        specs = row.get("specs") or row.get("specifications") or row.get("features") or ""
        tags = row.get("tags") or row.get("keywords") or ""
        
        # Nếu không có tên sản phẩm thì bỏ qua
        if not name:
            continue

        # ===== FORMAT TỐI ƯU CHO SEMANTIC SEARCH =====
        # Phần 1: Thông tin cốt lõi (quan trọng nhất, lên đầu)
        parts = []
        
        # Tên sản phẩm + thương hiệu (nếu có) - đây là phần quan trọng nhất
        if brand:
            parts.append(f"{name} - {brand}")
            # Thêm biến thể tìm kiếm: "Thương hiệu + Tên" và "Tên + Thương hiệu"
            parts.append(f"{brand} {name}")
        else:
            parts.append(name)
        
        # Danh mục (nếu có) - giúp phân loại
        if category:
            parts.append(f"Danh mục: {category}")
            # Thêm từ khóa liên quan dựa trên category
            category_lower = category.lower()
            if "điện thoại" in category_lower or "smartphone" in category_lower or "phone" in category_lower:
                parts.append("điện thoại smartphone mobile phone")
            elif "laptop" in category_lower or "máy tính" in category_lower:
                parts.append("laptop máy tính xách tay notebook")
            elif "camera" in category_lower or "máy ảnh" in category_lower:
                parts.append("camera máy ảnh máy quay")
            elif "tablet" in category_lower or "máy tính bảng" in category_lower:
                parts.append("tablet máy tính bảng")
            elif "pin" in category_lower or "sạc" in category_lower or "charger" in category_lower:
                parts.append("pin sạc dự phòng củ sạc charger")
        
        # Mô tả (làm sạch và rút gọn nếu quá dài)
        if description:
            # Giới hạn mô tả tối đa 500 ký tự để tránh quá dài
            desc_clean = description[:500] if len(description) > 500 else description
            # Loại bỏ các ký tự đặc biệt không cần thiết
            desc_clean = re.sub(r'\s+', ' ', desc_clean).strip()
            parts.append(f"Mô tả: {desc_clean}")
        
        # Thông số kỹ thuật / Tính năng (nếu có)
        if specs:
            specs_clean = str(specs).strip()[:300]  # Giới hạn 300 ký tự
            parts.append(f"Thông số: {specs_clean}")
        
        # Giá (nếu có)
        if price and str(price).strip() and str(price) != "0":
            try:
                price_num = float(str(price).replace(",", "").replace(".", ""))
                if price_num > 0:
                    parts.append(f"Giá: {price}")
            except:
                parts.append(f"Giá: {price}")
        
        # Tags/Keywords (nếu có) - thêm từ khóa tìm kiếm
        if tags:
            tags_str = str(tags).strip()
            if tags_str:
                parts.append(f"Từ khóa: {tags_str}")
        
        # SKU (nếu có)
        if sku:
            parts.append(f"Mã sản phẩm: {sku}")
        
        # Tồn kho (nếu có)
        if stock is not None:
            stock_status = "còn hàng" if stock > 0 else "hết hàng"
            parts.append(f"Tồn kho: {stock} ({stock_status})")

        # Ghép tất cả lại thành một đoạn text dễ tìm kiếm
        content = "\n".join(parts).strip()
        
        if not content or len(content) < 10:  # Bỏ qua nếu quá ngắn
            continue

        # Metadata để filter sau này
        metadata = {
            "id": row.get("id"),
            "name": name,
            "brand": brand or None,
            "category": category or None,
            "sku": sku or None,
            "source": "supabase_products",
            "table": SUPABASE_PRODUCTS_TABLE,
        }
        
        # Thêm stock vào metadata nếu có
        if stock is not None:
            metadata["stock"] = int(stock)

        documents.append(Document(page_content=content, metadata=metadata))

    print(f"→ Đã xây dựng {len(documents)} Document sản phẩm từ Supabase (đã format tối ưu).")
    return documents


def rebuild_product_vector_store():
    """Xóa vector_store cũ và build lại dữ liệu sản phẩm từ Supabase."""
    # Xóa toàn bộ dữ liệu vector_store cũ
    if os.path.exists(vector_store_dir):
        print(f"\nĐang xóa Vector Store cũ tại: {vector_store_dir} ...")
        shutil.rmtree(vector_store_dir)
        print("→ Đã xóa xong thư mục vector_store cũ.")

    # Lấy dữ liệu từ Supabase
    rows = fetch_products_from_supabase()
    if not rows:
        print("⚠ Không có dữ liệu sản phẩm từ Supabase. Bỏ qua bước build Vector Store sản phẩm.")
        return

    # Tạo Documents
    documents = build_product_documents(rows)
    if not documents:
        print("⚠ Không tạo được Document nào từ dữ liệu sản phẩm. Dừng.")
        return

    # Khởi tạo mô hình Embedding của OpenAI
    embeddings = OpenAIEmbeddings()

    # Tạo Vector Store từ các tài liệu (documents) theo từng batch nhỏ
    print("\nĐang mã hóa và lưu trữ dữ liệu sản phẩm vào Vector Store (Chroma)...")
    print("(Quá trình này có thể mất vài phút nếu dữ liệu lớn, vui lòng chờ...)")

    # Khởi tạo Chroma trống trước, sau đó add theo batch để tránh vượt giới hạn token mỗi request
    db = Chroma(
        embedding_function=embeddings,
        persist_directory=vector_store_dir,
    )

    BATCH_SIZE = 30  # 227 docs / 30 ≈ 8 batch, an toàn cho giới hạn 300k tokens/request
    for i in range(0, len(documents), BATCH_SIZE):
        batch_docs = documents[i : i + BATCH_SIZE]
        print(f"  → Đang xử lý batch {i // BATCH_SIZE + 1} ({len(batch_docs)} documents)...")
        db.add_documents(batch_docs)
        db.persist()

    print("\n✓ HOÀN TẤT BUILD VECTOR STORE SẢN PHẨM TỪ SUPABASE!")
    print(f"  → Đã lưu {len(documents)} documents vào thư mục: '{vector_store_dir}'")


# ========================================
# XỬ LÝ FILE PDF CHÍNH SÁCH ĐỔI TRẢ
# ========================================

def extract_text_from_pdf(path: str) -> str:
    """Trích xuất toàn bộ text từ PDF."""
    reader = PdfReader(path)
    pages = []
    for page in reader.pages:
        try:
            text = page.extract_text()
            if text:
                pages.append(text)
        except Exception:
            pages.append("")
    return "\n".join(pages)


def clean_text(text: str) -> str:
    """Làm sạch text: chuẩn hóa khoảng trắng, xuống dòng."""
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    # Gộp nhiều dòng trống thành 1
    text = re.sub(r"\n{3,}", "\n\n", text)
    # Gộp nhiều khoảng trắng thành 1
    text = re.sub(r"[ \t]{2,}", " ", text)
    return text.strip()


def chunk_text(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> List[str]:
    """Chia text thành các chunk với overlap."""
    if chunk_size <= 0:
        raise ValueError("chunk_size phải > 0")
    if overlap >= chunk_size:
        raise ValueError("overlap phải nhỏ hơn chunk_size")
    
    chunks = []
    start = 0
    text_length = len(text)
    max_chunks = 500  # Giới hạn an toàn để tránh vòng lặp vô hạn
    
    while start < text_length and len(chunks) < max_chunks:
        end = min(start + chunk_size, text_length)
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        
        # Tính start cho chunk tiếp theo
        if end >= text_length:
            break
        start = end - overlap
        if start <= 0:
            start = 1  # Đảm bảo luôn tiến về phía trước
    
    return chunks


def process_policy_pdf():
    """Xử lý PDF chính sách: extract -> clean -> chunk -> embed -> lưu vào Chroma."""
    if not os.path.exists(pdf_policy_path):
        print(f"\n[INFO] Không tìm thấy file PDF: {pdf_policy_path}")
        print("Bỏ qua bước xử lý policy.")
        return
    
    print("\n" + "="*60)
    print("ĐANG XỬ LÝ FILE PDF CHÍNH SÁCH ĐỔI TRẢ")
    print("="*60)
    
    # Bước 1: Trích xuất text
    print(f"1. Đang trích xuất text từ: {pdf_policy_path}")
    raw_text = extract_text_from_pdf(pdf_policy_path)
    print(f"   → Độ dài text gốc: {len(raw_text)} ký tự")
    
    # Bước 2: Làm sạch text
    print("2. Đang làm sạch text (preprocess)...")
    cleaned_text = clean_text(raw_text)
    print(f"   → Độ dài sau khi làm sạch: {len(cleaned_text)} ký tự")
    
    # Bước 3: Chia chunk
    print(f"3. Đang chia thành chunks (size={CHUNK_SIZE}, overlap={CHUNK_OVERLAP})...")
    print("   (Nếu file lớn, bước này có thể mất 10-30 giây...)")
    chunks = chunk_text(cleaned_text)
    print(f"   → Đã tạo {len(chunks)} chunk(s)")
    
    # Bước 4: Tạo Documents
    print("4. Đang tạo Documents cho LangChain...")
    documents = []
    for i, chunk_content in enumerate(chunks):
        doc = Document(
            page_content=chunk_content,
            metadata={
                "source": "chinh_sach_doi_tra_hang_hoa.pdf",
                "chunk_index": i,
                "type": "policy"
            }
        )
        documents.append(doc)
    
    # Bước 5: Embedding và lưu vào Chroma
    print("5. Đang embedding và lưu vào Chroma (collection: policy_returns)...")
    print("   (Quá trình này gọi OpenAI API, có thể mất vài giây...)")
    
    embeddings = OpenAIEmbeddings()
    
    # Lưu vào collection riêng tên 'policy_returns'
    db = Chroma.from_documents(
        documents=documents,
        embedding=embeddings,
        persist_directory=vector_store_dir,
        collection_name=policy_collection_name
    )
    
    print("\n✓ HOÀN TẤT XỬ LÝ PDF POLICY!")
    print(f"  → Đã lưu {len(documents)} chunks vào vector_store (collection: {policy_collection_name})")
    print("="*60)


if __name__ == "__main__":
    # Bước 1: Xóa vector_store cũ và build lại dữ liệu sản phẩm từ Supabase
    rebuild_product_vector_store()

    # Bước 2: Giữ nguyên luồng xử lý PDF chính sách và thêm vào cùng vector_store
<<<<<<< HEAD
    for i, chunk_content in enumerate(chunks):
=======
 for i, chunk_content in enumerate(chunks):
>>>>>>> 30818ab965b3fc7202e8e6de87b29b946bbae530
        doc = Document(
            page_content=chunk_content,
            metadata={
                "source": "chinh_sach_doi_tra_hang_hoa.pdf",
                "chunk_index": i,
                "type": "policy"
            }
        )
        documents.append(doc)
    
    # Bước 5: Embedding và lưu vào Chroma
    print("5. Đang embedding và lưu vào Chroma (collection: policy_returns)...")
    print("   (Quá trình này gọi OpenAI API, có thể mất vài giây...)")
    
    embeddings = OpenAIEmbeddings()
    
    # Lưu vào collection riêng tên 'policy_returns'
    db = Chroma.from_documents(
        documents=documents,
        embedding=embeddings,
        persist_directory=vector_store_dir,
        collection_name=policy_collection_name
    )
    
    print("\n✓ HOÀN TẤT XỬ LÝ PDF POLICY!")
    print(f"  → Đã lưu {len(documents)} chunks vào vector_store (collection: {policy_collection_name})")
    print("="*60)


# ========================================
# CHÍNH SÁCH ĐỔI TRẢ HÀNG HÓA
# ========================================

# Chạy bước fetch dữ liệu từ API trước
print("="*60)
print("BƯỚC 1: FETCH DỮ LIỆU TỪ API BACKEND")
print("="*60)

try:
    result = subprocess.run(
        [sys.executable, "fetch_api_to_csv.py"],  # Dùng sys.executable thay vì 'python'
        capture_output=True,
        text=True,
        check=True
    )
    print(result.stdout)
except subprocess.CalledProcessError as e:
    print(f"❌ Lỗi khi fetch API: {e}")
    print(e.stderr)
    exit()
except FileNotFoundError:
    print("❌ Không tìm thấy file fetch_api_to_csv.py")
    exit()

print("\n" + "="*60)
print("BƯỚC 2: XỬ LÝ VÀ TẠO VECTOR STORE TỪ CSV")
print("="*60)

try:
    print(f"Đang tải file: {csv_file_path}")
    loader = CSVLoader(
        file_path=csv_file_path,
        encoding='utf-8-sig',
        source_column='productName'
    )
    documents = loader.load()
    
    print(f"Đã tải thành công {len(documents)} sản phẩm (tài liệu).")
    
    embeddings = OpenAIEmbeddings()
    
    # Xử lý theo batch để tránh token limit
    print(f"\n⚙️  Đang mã hóa {len(documents)} sản phẩm theo batch ({BATCH_SIZE} sản phẩm/lần)...")
    print("(Quá trình này có thể mất vài phút, vui lòng chờ...)")
    
    # Xóa vector store cũ nếu tồn tại
    if os.path.exists(vector_store_dir):
        import shutil
        shutil.rmtree(vector_store_dir)
        print(f"✓ Đã xóa vector store cũ")
    
    # Xử lý batch đầu tiên (tạo vector store)
    first_batch = documents[:BATCH_SIZE]
    db = Chroma.from_documents(
        documents=first_batch,
        embedding=embeddings,
        persist_directory=vector_store_dir
    )
    print(f"✓ Đã xử lý batch 1/{(len(documents)-1)//BATCH_SIZE + 1} ({len(first_batch)} sản phẩm)")
    
    # Xử lý các batch tiếp theo (thêm vào vector store)
    for i in range(BATCH_SIZE, len(documents), BATCH_SIZE):
        batch = documents[i:i+BATCH_SIZE]
        db.add_documents(batch)
        batch_num = (i // BATCH_SIZE) + 1
        total_batches = (len(documents)-1)//BATCH_SIZE + 1
        print(f"✓ Đã xử lý batch {batch_num}/{total_batches} ({len(batch)} sản phẩm)")
    
    print("\n✓ HOÀN TẤT XỬ LÝ PRODUCTS!")
    print(f"  → Đã lưu {len(documents)} sản phẩm vào vector_store")

except Exception as e:
    print(f"\n❌ LỖI: {e}")
    import traceback
    traceback.print_exc()

# Chạy xử lý PDF policy
if __name__ == "__main__":
    process_policy_pdf()