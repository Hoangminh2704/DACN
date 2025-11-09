import os
import pandas as pd
from langchain_community.document_loaders import CSVLoader
from langchain_community.vectorstores import Chroma
from langchain_openai import OpenAIEmbeddings
from dotenv import load_dotenv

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