import os
import pandas as pd
import re
from typing import List
from langchain_community.document_loaders import CSVLoader
from langchain_community.vectorstores import Chroma
from langchain_openai import OpenAIEmbeddings
from langchain.schema import Document
from dotenv import load_dotenv
from pypdf import PdfReader

# --- CÀI ĐẶT ---
load_dotenv() # Tải API key từ file .env

# Kiểm tra xem API key đã được tải chưa
if os.getenv("OPENAI_API_KEY") is None:
    print("Lỗi: OPENAI_API_KEY không được tìm thấy.")
    print("Hãy chắc chắn bạn đã tạo file .env và đặt key vào đó.")
    exit()

# Đường dẫn đến file CSV và thư mục lưu trữ Vector Store
csv_file_path = 'data/products.csv'
vector_store_dir = 'vector_store' # Tên thư mục để lưu "bộ nhớ"
pdf_policy_path = 'data/chinh_sach_doi_tra_hang_hoa.pdf'
policy_collection_name = 'policy_returns'

# Chunking config
CHUNK_SIZE = 1000  # Tăng lên để giảm số chunk
CHUNK_OVERLAP = 100  # Giảm overlap để tránh tính toán nhiều

print("Đang bắt đầu quá trình xử lý dữ liệu...")

try:
    # --- 1. LOAD (Tải dữ liệu) ---
    # Chúng ta dùng CSVLoader để đọc file products.csv
    # 'productName' là cột quan trọng nhất, chúng ta chỉ định nó là 'source_column'
    # Các cột khác sẽ tự động được thêm vào 'metadata' (siêu dữ liệu)
    print(f"Đang tải file: {csv_file_path}")
    loader = CSVLoader(
        file_path=csv_file_path,
        encoding='utf-8-sig', # Đảm bảo đọc tiếng Việt đúng
        source_column='productName' 
    )
    documents = loader.load()
    
    # In ra để kiểm tra
    print(f"Đã tải thành công {len(documents)} sản phẩm (tài liệu).")
    # print("\n--- Dữ liệu mẫu (sản phẩm đầu tiên): ---")
    # print(documents[0].page_content) # Nội dung chính (tên sản phẩm)
    # print(documents[0].metadata) # Các thông tin khác (giá, brand,...)

    # --- 2. EMBED & 3. STORE (Mã hóa & Lưu trữ) ---
    # (Với CSV, chúng ta không cần "Chunking" (cắt nhỏ) vì mỗi hàng đã là 1 tài liệu)

    # Khởi tạo mô hình Embedding của OpenAI
    embeddings = OpenAIEmbeddings()

    # Tạo Vector Store từ các tài liệu (documents)
    # Đây là lúc quá trình "Mã hóa" (gọi API OpenAI) và "Lưu trữ" diễn ra
    print("\nĐang mã hóa và lưu trữ dữ liệu vào Vector Store...")
    print(f"(Quá trình này có thể mất vài phút nếu dữ liệu lớn, vui lòng chờ...)")
    
    db = Chroma.from_documents(
        documents=documents,
        embedding=embeddings,
        persist_directory=vector_store_dir # Lưu vào thư mục 'vector_store'
    )
    
    print("\n--- HOÀN TẤT GIAI ĐOẠN 1! ---")
    print(f"Đã xử lý và lưu trữ thành công vào thư mục: '{vector_store_dir}'")

except Exception as e:
    print(f"\n--- ĐÃ XẢY RA LỖI ---")
    print(e)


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


# Chạy xử lý PDF policy
if __name__ == "__main__":
    process_policy_pdf()