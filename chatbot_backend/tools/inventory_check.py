from langchain_core.tools import tool
from typing import Optional
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from config.settings import settings

# Import Supabase nếu có
try:
    from supabase import create_client, Client
    supabase_client: Optional[Client] = None
    
    if settings.SUPABASE_URL and settings.SUPABASE_KEY:
        supabase_client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
except Exception as e:
    print(f"⚠ Supabase client init failed: {e}")
    supabase_client = None

@tool
def inventory_check_tool(product_name: str) -> str:
    """
    Kiểm tra số lượng tồn kho của một sản phẩm.
    Args:
        product_name: Tên sản phẩm cần kiểm tra
    Returns:
        JSON string với thông tin tồn kho
    """
    print(f"[Inventory Check] Product: '{product_name}'")
    
    if supabase_client:
        try:
            response = supabase_client.table(settings.SUPABASE_PRODUCTS_TABLE).select("*").ilike("productName", f"%{product_name}%").limit(1).execute()
            
            if response.data:
                row = response.data[0]
                stock = row.get("quantity") or row.get("stock") or 0
                status = "còn hàng" if stock > 0 else "hết hàng"
                
                return f'{{"product": "{row.get("productName")}", "stock": {stock}, "status": "{status}"}}'
            
            return f'{{"product": "{product_name}", "status": "không tìm thấy"}}'
        
        except Exception as e:
            print(f"[Inventory Check] Error: {e}")
    
    # Fallback mock data
    import random
    stock = random.randint(0, 50)
    status = "còn hàng" if stock > 0 else "hết hàng"
    return f'{{"product": "{product_name}", "stock": {stock}, "status": "{status}", "note": "dữ liệu giả lập"}}'
