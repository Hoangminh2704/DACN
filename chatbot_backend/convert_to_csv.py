import pandas as pd
import json

# Định nghĩa đường dẫn file
json_file_path = 'data/products.json'
csv_file_path = 'data/products.csv'

print(f"Đang đọc file '{json_file_path}'...")

try:
    # 1. Đọc file JSON bằng pandas
    df = pd.read_json(json_file_path)

    # 2. Xử lý "làm phẳng" dữ liệu (Rất quan trọng cho RAG)

    # Biến cột 'rating' (là object) thành 2 cột riêng: 'rating_rate' và 'rating_count'
    if 'rating' in df.columns:
        df['rating_rate'] = df['rating'].apply(lambda x: x.get('rate') if isinstance(x, dict) else None)
        df['rating_count'] = df['rating'].apply(lambda x: x.get('count') if isinstance(x, dict) else None)
        df = df.drop(columns=['rating'])  # Xóa cột 'rating' gốc

    # Biến cột 'size' (là list) thành một chuỗi văn bản, ví dụ: "XL, S, M, L"
    if 'size' in df.columns:
        df['size'] = df['size'].apply(lambda x: ', '.join(x) if isinstance(x, list) else x)

    # Biến cột 'color' (là list) thành một chuỗi văn bản, ví dụ: "Gray, Silver"
    if 'color' in df.columns:
        df['color'] = df['color'].apply(lambda x: ', '.join(x) if isinstance(x, list) else x)
        
    # Loại bỏ các cột không cần thiết cho chatbot (ví dụ: imageUrl)
    if 'imageUrl' in df.columns:
        df = df.drop(columns=['imageUrl'])
    
    # Bạn có thể thêm các bước làm sạch dữ liệu khác ở đây...

    # 3. Lưu ra file CSV
    # dùng 'utf-8-sig' để đảm bảo tiếng Việt hiển thị đúng khi mở bằng Excel
    df.to_csv(csv_file_path, index=False, encoding='utf-8-sig')

    print(f"--- THÀNH CÔNG! ---")
    print(f"Đã chuyển đổi và làm phẳng dữ liệu, lưu tại: '{csv_file_path}'")
    print("\nXem thử 5 dòng đầu tiên của file CSV:")
    print(df.head().to_string()) # In 5 dòng đầu ra màn hình

except Exception as e:
    print(f"--- LỖI ---")
    print(f"Đã xảy ra lỗi: {e}")