"""Realtime service for dynamic product data."""
import psycopg2
from psycopg2.extras import RealDictCursor
from typing import Optional, List, Dict, Any
from datetime import datetime
import re

from config.settings import settings


class RealtimeService:
    """Service để query dữ liệu động (realtime) từ database"""
    
    def __init__(self):
        base_url = settings.DATABASE_URL
        self.db_url = self._clean_database_url(base_url)
    
    def _clean_database_url(self, url: str) -> str:
        """Clean database URL to be psycopg2-compatible."""
        cleaned = re.sub(r'\?.*$', '', url)
        print(f"🔗 Database URL cleaned: {cleaned[:50]}...")
        return cleaned
    
    def _get_connection(self):
        """Get database connection."""
        return psycopg2.connect(self.db_url)
    
    def get_product_dynamic_data(
        self,
        merchant_id: str,
        product_id: str
    ) -> Optional[Dict[str, Any]]:
        """Fetch realtime product data (price, stock, variants)."""
        try:
            conn = self._get_connection()
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            
            query = """
                SELECT 
                    id,
                    "productName",
                    price,
                    "oldPrice",
                    quantity,
                    "stockStatus",
                    variants,
                    "imageUrl",
                    link,
                    "createdAt",
                    "updatedAt"
                FROM "Product"
                WHERE "storeId" = %s AND id = %s
                LIMIT 1
            """
            
            cursor.execute(query, (merchant_id, int(product_id)))
            product = cursor.fetchone()
            
            cursor.close()
            conn.close()
            
            if not product:
                return None
            
            result = {
                "id": product["id"],
                "productName": product["productName"],
                "price": float(product["price"]) if product["price"] else 0,
                "oldPrice": float(product["oldPrice"]) if product.get("oldPrice") else None,
                "discount": None,
                "quantity": product["quantity"],
                "stockStatus": product["stockStatus"],
                "variants": product.get("variants", []),
                "imageUrl": product.get("imageUrl"),
                "link": product.get("link"),
                "updatedAt": product["updatedAt"].isoformat() if product.get("updatedAt") else None
            }
            
            if result["oldPrice"] and result["oldPrice"] > result["price"]:
                discount_percent = ((result["oldPrice"] - result["price"]) / result["oldPrice"]) * 100
                result["discount"] = f"{int(discount_percent)}%"
            
            return result
            
        except Exception as e:
            print(f"❌ Error fetching dynamic data: {e}")
            return None

    def get_product_full_data(
        self,
        merchant_id: str,
        product_id: str
    ) -> Optional[Dict[str, Any]]:
        """Fetch full product data for indexing."""
        try:
            conn = self._get_connection()
            cursor = conn.cursor(cursor_factory=RealDictCursor)

            query = """
                SELECT
                    id,
                    "productName",
                    category,
                    description,
                    attributes,
                    variants,
                    "stockStatus",
                    "createdAt",
                    "updatedAt"
                FROM "Product"
                WHERE "storeId" = %s AND id = %s
                LIMIT 1
            """

            cursor.execute(query, (merchant_id, int(product_id)))
            product = cursor.fetchone()

            cursor.close()
            conn.close()

            if not product:
                return None

            return {
                "id": product["id"],
                "productName": product["productName"],
                "category": product.get("category"),
                "description": product.get("description"),
                "attributes": product.get("attributes"),
                "variants": product.get("variants"),
                "stockStatus": product.get("stockStatus"),
                "updatedAt": product["updatedAt"].isoformat() if product.get("updatedAt") else None
            }

        except Exception as e:
            print(f"❌ Error fetching full product data: {e}")
            return None
    
    def search_products_by_name(
        self,
        merchant_id: str,
        search_term: str,
        limit: int = 10
    ) -> List[Dict[str, Any]]:
        """Search products by name for realtime data."""
        try:
            conn = self._get_connection()
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            
            query = """
                SELECT 
                    id,
                    "productName",
                    category,
                    price,
                    "oldPrice",
                    quantity,
                    "stockStatus",
                    variants,
                    "imageUrl",
                    link
                FROM "Product"
                WHERE "storeId" = %s 
                  AND "productName" ILIKE %s
                ORDER BY "createdAt" DESC
                LIMIT %s
            """
            
            cursor.execute(query, (merchant_id, f"%{search_term}%", limit))
            products = cursor.fetchall()
            
            cursor.close()
            conn.close()
            
            results = []
            for p in products:
                product = {
                    "id": p["id"],
                    "productName": p["productName"],
                    "category": p.get("category"),
                    "price": float(p["price"]) if p["price"] else 0,
                    "oldPrice": float(p["oldPrice"]) if p.get("oldPrice") else None,
                    "quantity": p["quantity"],
                    "stockStatus": p["stockStatus"],
                    "variants": p.get("variants", []),
                    "imageUrl": p.get("imageUrl"),
                    "link": p.get("link")
                }
                
                if product["oldPrice"] and product["oldPrice"] > product["price"]:
                    discount = ((product["oldPrice"] - product["price"]) / product["oldPrice"]) * 100
                    product["discount"] = f"{int(discount)}%"
                else:
                    product["discount"] = None
                
                results.append(product)
            
            return results
            
        except Exception as e:
            print(f"❌ Error searching products: {e}")
            return []
    
    def get_products_by_category(
        self,
        merchant_id: str,
        category: str,
        limit: int = 20
    ) -> List[Dict[str, Any]]:
        """
        Lấy products theo category với dynamic data
        
        Args:
            merchant_id: Merchant ID
            category: Category name
            limit: Số lượng kết quả
            
        Returns:
            List of products
        """
        try:
            conn = self._get_connection()
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            
            query = """
                SELECT 
                    id,
                    "productName",
                    category,
                    price,
                    "oldPrice",
                    quantity,
                    "stockStatus",
                    variants
                FROM "Product"
                WHERE "storeId" = %s 
                  AND category ILIKE %s
                ORDER BY "createdAt" DESC
                LIMIT %s
            """
            
            cursor.execute(query, (merchant_id, category, limit))
            products = cursor.fetchall()
            
            cursor.close()
            conn.close()
            
            results = []
            for p in products:
                product = dict(p)
                if product.get("oldPrice") and product["oldPrice"] > product["price"]:
                    discount = ((product["oldPrice"] - product["price"]) / product["oldPrice"]) * 100
                    product["discount"] = f"{int(discount)}%"
                else:
                    product["discount"] = None
                results.append(product)
            
            return results
            
        except Exception as e:
            print(f"❌ Error fetching products by category: {e}")
            return []

    def get_latest_products(
        self,
        merchant_id: str,
        limit: int = 5
    ) -> List[Dict[str, Any]]:
        """Lấy danh sách sản phẩm mới nhất cho store (realtime)."""
        try:
            conn = self._get_connection()
            cursor = conn.cursor(cursor_factory=RealDictCursor)

            query = """
                SELECT 
                    id,
                    "productName",
                    category,
                    price,
                    "oldPrice",
                    quantity,
                    "stockStatus",
                    variants,
                    "imageUrl",
                    "createdAt"
                FROM "Product"
                WHERE "storeId" = %s
                ORDER BY "createdAt" DESC
                LIMIT %s
            """

            cursor.execute(query, (merchant_id, limit))
            products = cursor.fetchall()

            cursor.close()
            conn.close()

            results = []
            for p in products:
                product = {
                    "id": p["id"],
                    "productName": p["productName"],
                    "category": p.get("category"),
                    "price": float(p["price"]) if p["price"] else 0,
                    "oldPrice": float(p["oldPrice"]) if p.get("oldPrice") else None,
                    "quantity": p.get("quantity"),
                    "stockStatus": p.get("stockStatus"),
                    "variants": p.get("variants", []),
                    "imageUrl": p.get("imageUrl"),
                    "createdAt": p.get("createdAt").isoformat() if p.get("createdAt") else None
                }

                if product["oldPrice"] and product["oldPrice"] > product["price"]:
                    discount = ((product["oldPrice"] - product["price"]) / product["oldPrice"]) * 100
                    product["discount"] = f"{int(discount)}%"
                else:
                    product["discount"] = None

                results.append(product)

            return results

        except Exception as e:
            print(f"❌ Error fetching latest products: {e}")
            return []
    
    def check_variant_availability(
        self,
        merchant_id: str,
        product_id: str,
        variant_options: Optional[Dict[str, str]] = None
    ) -> Dict[str, Any]:
        """
        Check availability của specific variant
        
        Args:
            merchant_id: Merchant ID
            product_id: Product ID
            variant_options: Dict như {"color": "Red", "size": "M"}
            
        Returns:
            Dict với availability info
        """
        try:
            product = self.get_product_dynamic_data(merchant_id, product_id)
            
            if not product:
                return {"available": False, "reason": "Product not found"}
            
            if product["quantity"] <= 0:
                return {
                    "available": False,
                    "reason": "Out of stock",
                    "stockStatus": product["stockStatus"]
                }
            
            if variant_options and product.get("variants"):
                pass
            
            return {
                "available": True,
                "quantity": product["quantity"],
                "price": product["price"],
                "stockStatus": product["stockStatus"]
            }
            
        except Exception as e:
            print(f"❌ Error checking variant: {e}")
            return {"available": False, "reason": str(e)}


realtime_service = RealtimeService()
