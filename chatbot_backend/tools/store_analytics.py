"""Store analytics tool (always filter by storeId)."""
import requests
from langchain_core.tools import tool

@tool
def store_analytics_tool(store_id: str, query_type: str) -> str:
    """Thống kê dữ liệu cửa hàng (tổng sản phẩm, giá cao nhất, rẻ nhất...)."""

    api_url = f"http://localhost:4000/api/products?storeId={store_id}"
    
    try:
        response = requests.get(api_url)
        if response.status_code != 200:
            return "Xin lỗi, hiện tại không thể kết nối đến cơ sở dữ liệu của cửa hàng."
        
        data = response.json()
        
        products = data.get("products", []) if isinstance(data, dict) else data
        
        if not products:
            return "Cửa hàng hiện tại chưa có sản phẩm nào."

        if query_type == "total_products":
            return f"Tổng số sản phẩm là {len(products)}."
            
        elif query_type == "highest_price":
            max_p = max(products, key=lambda x: x.get('price', 0))
            return f"Sản phẩm cao giá nhất là '{max_p.get('productName', max_p.get('name'))}' với giá {max_p.get('price')} VNĐ."
            
        elif query_type == "lowest_price":
            min_p = min(products, key=lambda x: x.get('price', 0))
            return f"Sản phẩm rẻ nhất là '{min_p.get('productName', min_p.get('name'))}' với giá {min_p.get('price')} VNĐ."
            
        elif query_type == "in_stock_count":
            in_stock = sum(1 for p in products if p.get('quantity', 0) > 0)
            return f"Hiện cửa hàng đang có {in_stock} mẫu sản phẩm còn hàng."
            
        return f"Tổng số sản phẩm là {len(products)}."
        
    except Exception as e:
        return f"Hệ thống gặp trục trặc khi thống kê dữ liệu: {str(e)}"