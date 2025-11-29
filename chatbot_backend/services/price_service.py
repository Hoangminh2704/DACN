import re
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from config.settings import settings

class PriceService:
    """Xử lý logic phân tích và filter giá tiền"""
    
    @staticmethod
    def extract_price_from_query(query: str) -> dict:
        """
        Phân tích câu truy vấn để tìm điều kiện giá.
        Returns: {"min": int, "max": int} hoặc {}
        """
        query = query.lower()
        price_filter = {}
        
        # Pattern 1: "dưới X triệu"
        match = re.search(settings.PRICE_PATTERNS["under"], query)
        if match:
            amount = float(match.group(1))
            price_filter["max"] = int(amount * 1_000_000)
            return price_filter
        
        # Pattern 2: "trên X triệu"
        match = re.search(settings.PRICE_PATTERNS["over"], query)
        if match:
            amount = float(match.group(1))
            price_filter["min"] = int(amount * 1_000_000)
            return price_filter
        
        # Pattern 3: "từ X đến Y triệu"
        match = re.search(settings.PRICE_PATTERNS["range_words"], query)
        if match:
            min_amount = float(match.group(1))
            max_amount = float(match.group(2))
            price_filter["min"] = int(min_amount * 1_000_000)
            price_filter["max"] = int(max_amount * 1_000_000)
            return price_filter
        
        # Pattern 4: "X-Y triệu"
        match = re.search(settings.PRICE_PATTERNS["range_dash"], query)
        if match:
            min_amount = float(match.group(1))
            max_amount = float(match.group(2))
            price_filter["min"] = int(min_amount * 1_000_000)
            price_filter["max"] = int(max_amount * 1_000_000)
            return price_filter
        
        # Pattern 5: "khoảng X triệu" (±10%)
        match = re.search(settings.PRICE_PATTERNS["approx"], query)
        if match:
            amount = float(match.group(1))
            base_price = int(amount * 1_000_000)
            price_filter["min"] = int(base_price * 0.9)
            price_filter["max"] = int(base_price * 1.1)
            return price_filter
        
        # Pattern 6: "X triệu" (±5%)
        match = re.search(settings.PRICE_PATTERNS["exact"], query)
        if match:
            amount = float(match.group(1))
            base_price = int(amount * 1_000_000)
            price_filter["min"] = int(base_price * 0.95)
            price_filter["max"] = int(base_price * 1.05)
            return price_filter
        
        return price_filter
    
    @staticmethod
    def is_price_in_range(price: float, price_filter: dict) -> bool:
        """Kiểm tra giá có nằm trong khoảng cho phép không"""
        if not price_filter:
            return True
        
        min_price = price_filter.get("min", 0)
        max_price = price_filter.get("max", float('inf'))
        
        return min_price <= price <= max_price

price_service = PriceService()
