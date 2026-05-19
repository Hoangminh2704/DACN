import pandas as pd
import json

json_file_path = 'data/products.json'
csv_file_path = 'data/products.csv'

print(f"Đang đọc file '{json_file_path}'...")

try:
    df = pd.read_json(json_file_path)

    if 'rating' in df.columns:
        df['rating_rate'] = df['rating'].apply(lambda x: x.get('rate') if isinstance(x, dict) else None)
        df['rating_count'] = df['rating'].apply(lambda x: x.get('count') if isinstance(x, dict) else None)
        df = df.drop(columns=['rating'])

    if 'size' in df.columns:
        df['size'] = df['size'].apply(lambda x: ', '.join(x) if isinstance(x, list) else x)

    if 'color' in df.columns:
        df['color'] = df['color'].apply(lambda x: ', '.join(x) if isinstance(x, list) else x)
        
    if 'imageUrl' in df.columns:
        df = df.drop(columns=['imageUrl'])

    df.to_csv(csv_file_path, index=False, encoding='utf-8-sig')

    print(f"--- THÀNH CÔNG! ---")
    print(f"Đã chuyển đổi và làm phẳng dữ liệu, lưu tại: '{csv_file_path}'")
    print("\nXem thử 5 dòng đầu tiên của file CSV:")
    print(df.head().to_string())

except Exception as e:
    print(f"--- LỖI ---")
    print(f"Đã xảy ra lỗi: {e}")