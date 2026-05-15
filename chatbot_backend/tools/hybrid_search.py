"""
Hybrid search tool - Combines Qdrant vector store with realtime DB data
Uses Qdrant (synced by Node.js backend) for semantic search
"""
from langchain_core.tools import tool
from typing import Optional, List, Dict, Any
import json
import re
import unicodedata

from services.qdrant_service import qdrant_service
from services.realtime_service import realtime_service
from services.vector_service import vector_service  # For policy search (ChromaDB)
from services.product_service import product_service


def _normalize_text(value: str) -> str:
    return re.sub(r"\s+", " ", value.lower()).strip()


def _extract_query_tokens(query: str) -> list[str]:
    cleaned = re.sub(r"[^\w\s]", " ", query.lower())
    tokens = [token for token in cleaned.split() if len(token) > 1]
    return tokens[:5]


def _matches_query(name: str, tokens: list[str]) -> bool:
    if not name or not tokens:
        return False
    haystack = _normalize_text(name)
    # Be permissive: a product should match if it contains at least one meaningful token.
    # Strict all-token matching is too harsh for modifier queries like "pin trâu".
    return any(token in haystack for token in tokens)


def _slugify_name(name: str) -> str:
    normalized = unicodedata.normalize("NFKD", name)
    ascii_text = "".join(char for char in normalized if not unicodedata.combining(char))
    cleaned = re.sub(r"[^a-zA-Z0-9\s-]", "", ascii_text.lower())
    return re.sub(r"\s+", "-", cleaned).strip("-")


def _build_product_slug(name: str | None, product_id: str | int) -> str:
    base = _slugify_name(name or "product")
    return f"{base}-{product_id}" if base else str(product_id)


def _detect_primary_category(query: str) -> str | None:
    query_lower = query.lower()
    if "laptop" in query_lower:
        return "laptop"
    if "điện thoại" in query_lower or "dien thoai" in query_lower:
        return "điện thoại"
    return None


def _is_accessory(item: dict) -> bool:
    category = (item.get("category") or "").lower()
    name = (item.get("name") or "").lower()
    return "phụ kiện" in category or "phu kien" in category or "accessory" in category or "accessory" in name


def _matches_category(item: dict, category: str) -> bool:
    category_value = (item.get("category") or "").lower()
    name_value = (item.get("name") or "").lower()
    return category in category_value or category in name_value


@tool
def hybrid_product_search(query: str, merchant_id: str) -> str:
    """
    Tìm kiếm sản phẩm với HYBRID approach:
    1. Dùng Qdrant vector store để tìm sản phẩm liên quan (semantic search)
    2. Query DB để lấy dynamic data (giá, stock, variants) REALTIME
    3. Combine cả hai trong response
    
    Use this tool when user asks about products, especially when asking about:
    - Price, discount, promotion
    - Stock availability
    - Product variants (size, color)
    
    Args:
        query: User's search query
        merchant_id: Merchant ID to scope the search
    
    Returns:
        JSON string containing products with both static and dynamic data
    """
    try:
        print(f"🔍 Hybrid search (Qdrant): '{query}' for merchant {merchant_id}")
        
        # Step 1: Qdrant semantic search
        qdrant_results = qdrant_service.similarity_search_by_store(
            query=query,
            store_id=merchant_id,
            k=10
        )

        generic_query = bool(
            re.search(r"sản phẩm|product|có gì|có những|danh sách", query, re.IGNORECASE)
        )
        query_tokens = [] if generic_query else _extract_query_tokens(query)
        primary_category = None if generic_query else _detect_primary_category(query)
        wants_accessory = bool(re.search(r"phụ kiện|phu kien|accessory", query, re.IGNORECASE))
        
        if not qdrant_results:
            print("⚠️  Qdrant returned no results. Falling back to DB search...")
            db_results = realtime_service.search_products_by_name(
                merchant_id=merchant_id,
                search_term=query,
                limit=5
            )

            # Fallback only for generic queries like "có những sản phẩm nào"
            if not db_results and generic_query:
                db_results = realtime_service.get_latest_products(
                    merchant_id=merchant_id,
                    limit=5
                )

            # Final fallback: reuse the same semantic product search used by /semantic-search
            # so multi-agent can still return relevant products even when Qdrant is sparse.
            if not db_results:
                fallback_result = product_service.search_products(
                    query=query,
                    store_id=merchant_id,
                    limit=5,
                )
                db_results = fallback_result.get("products", [])

            if not db_results:
                return json.dumps({
                    "found": False,
                    "message": "Không tìm thấy sản phẩm phù hợp.",
                    "products": []
                }, ensure_ascii=False)

            products = []
            for item in db_results:
                if query_tokens and not _matches_query(item.get("productName", ""), query_tokens):
                    continue
                if primary_category and not _matches_category(
                    {"name": item.get("productName", ""), "category": item.get("category", "")},
                    primary_category,
                ):
                    continue
                if primary_category and not wants_accessory and _is_accessory(
                    {"name": item.get("productName", ""), "category": item.get("category", "")}
                ):
                    continue
                product_id = str(item.get("id", ""))
                products.append({
                    "id": str(item.get("id", "")),
                    "name": item.get("productName", ""),
                    "category": item.get("category", ""),
                    "description": "",
                    "price": item.get("price"),
                    "oldPrice": item.get("oldPrice"),
                    "discount": item.get("discount"),
                    "quantity": item.get("quantity"),
                    "stockStatus": item.get("stockStatus"),
                    "variants": item.get("variants", [])[:3] if item.get("variants") else [],
                    "imageUrl": item.get("imageUrl"),
                    "link": item.get("link"),
                    "slug": _build_product_slug(item.get("productName"), product_id),
                    "source": "db_fallback"
                })

            return json.dumps({
                "found": True,
                "count": len(products),
                "products": products,
                "warning": "Đang dùng dữ liệu realtime từ DB vì vector store chưa được sync."
            }, ensure_ascii=False)
        
        # Step 2: Lấy dynamic data từ DB cho mỗi product
        products = []
        seen_ids: set[str] = set()

        # If query is specific, pull keyword matches from DB and prefer them
        if not generic_query:
            db_matches = realtime_service.search_products_by_name(
                merchant_id=merchant_id,
                search_term=query,
                limit=5
            )
            for item in db_matches or []:
                if query_tokens and not _matches_query(item.get("productName", ""), query_tokens):
                    continue
                if primary_category and not _matches_category(
                    {"name": item.get("productName", ""), "category": item.get("category", "")},
                    primary_category,
                ):
                    continue
                if primary_category and not wants_accessory and _is_accessory(
                    {"name": item.get("productName", ""), "category": item.get("category", "")}
                ):
                    continue
                product_id = str(item.get("id", ""))
                if not product_id or product_id in seen_ids:
                    continue
                seen_ids.add(product_id)
                products.append({
                    "id": product_id,
                    "name": item.get("productName", ""),
                    "category": item.get("category", ""),
                    "description": "",
                    "price": item.get("price"),
                    "oldPrice": item.get("oldPrice"),
                    "discount": item.get("discount"),
                    "quantity": item.get("quantity"),
                    "stockStatus": item.get("stockStatus"),
                    "variants": item.get("variants", [])[:3] if item.get("variants") else [],
                    "imageUrl": item.get("imageUrl"),
                    "link": item.get("link"),
                    "slug": _build_product_slug(item.get("productName"), product_id),
                    "source": "db_keyword"
                })

        for result in qdrant_results:
            product_id = result.get("id")
            
            if not product_id:
                continue

            if str(product_id) in seen_ids:
                continue
            seen_ids.add(str(product_id))
            
            # Get REALTIME data from DB
            dynamic_data = realtime_service.get_product_dynamic_data(
                merchant_id=merchant_id,
                product_id=product_id
            )
            
            if not dynamic_data:
                # Fallback to Qdrant data if DB query fails
                product = {
                    "id": product_id,
                    "name": result.get("name", ""),
                    "category": result.get("category", ""),
                    "description": result.get("description", "")[:200],
                    "price": result.get("price"),
                    "stockStatus": result.get("stock_status", "IN_STOCK"),
                    "imageUrl": result.get("image_url"),
                    "link": result.get("link"),
                    "slug": _build_product_slug(result.get("name", ""), product_id),
                    "variants": [],
                    "source": "qdrant_only"
                }
            else:
                # Combine Qdrant + DB data
                product = {
                    "id": product_id,
                    "name": dynamic_data.get("productName", result.get("name", "")),
                    "category": result.get("category", ""),
                    "description": result.get("description", "")[:200],
                    "price": dynamic_data.get("price"),
                    "oldPrice": dynamic_data.get("oldPrice"),
                    "discount": dynamic_data.get("discount"),
                    "quantity": dynamic_data.get("quantity"),
                    "stockStatus": dynamic_data.get("stockStatus"),
                    "imageUrl": dynamic_data.get("imageUrl") or result.get("image_url"),
                    "link": dynamic_data.get("link") or result.get("link"),
                    "slug": _build_product_slug(dynamic_data.get("productName"), product_id),
                    "variants": dynamic_data.get("variants", [])[:3] if dynamic_data.get("variants") else [],
                    "updatedAt": dynamic_data.get("updatedAt")
                }
            if query_tokens and not _matches_query(product.get("name", ""), query_tokens):
                continue
            if primary_category and not _matches_category(product, primary_category):
                continue
            if primary_category and not wants_accessory and _is_accessory(product):
                continue
            products.append(product)
        
        return json.dumps({
            "found": True,
            "count": len(products),
            "products": products
        }, ensure_ascii=False)
        
    except Exception as e:
        print(f"❌ Hybrid search error: {e}")
        return json.dumps({
            "found": False,
            "error": str(e),
            "products": []
        }, ensure_ascii=False)


@tool
def get_product_price_and_stock(product_name: str, merchant_id: str) -> str:
    """
    Lấy giá và tồn kho REALTIME của một sản phẩm cụ thể.
    PHẢI dùng tool này khi user hỏi về giá hoặc còn hàng không.
    KHÔNG được dùng dữ liệu từ vector store cho giá/stock.
    
    Args:
        product_id: Product ID
        merchant_id: Merchant ID
    
    Returns:
        JSON string with realtime price, stock, discount info
    """
    try:
        print(f"💰 Getting realtime price/stock for product '{product_name}'")

        dynamic_data = None
        if isinstance(product_name, str) and product_name.isdigit():
            dynamic_data = realtime_service.get_product_dynamic_data(
                merchant_id=merchant_id,
                product_id=product_name
            )
        else:
            matches = realtime_service.search_products_by_name(
                merchant_id=merchant_id,
                search_term=product_name,
                limit=1
            )
            if matches:
                dynamic_data = realtime_service.get_product_dynamic_data(
                    merchant_id=merchant_id,
                    product_id=str(matches[0]["id"])
                )
        
        if not dynamic_data:
            return json.dumps({
                "found": False,
                "message": "Không tìm thấy sản phẩm."
            }, ensure_ascii=False)
        
        return json.dumps({
            "found": True,
            "product": {
                "id": dynamic_data["id"],
                "name": dynamic_data["productName"],
                "price": dynamic_data["price"],
                "oldPrice": dynamic_data.get("oldPrice"),
                "discount": dynamic_data.get("discount"),
                "quantity": dynamic_data["quantity"],
                "stockStatus": dynamic_data["stockStatus"],
                "variants": dynamic_data.get("variants", []),
                "updatedAt": dynamic_data.get("updatedAt")
            }
        }, ensure_ascii=False)
        
    except Exception as e:
        print(f"❌ Error getting price/stock: {e}")
        return json.dumps({
            "found": False,
            "error": str(e)
        }, ensure_ascii=False)


@tool
def search_policy(query: str, merchant_id: str) -> str:
    """
    Tìm kiếm thông tin chính sách (return, warranty, shipping, payment, etc.)
    Data này là STATIC nên dùng vector store là đủ.
    
    Args:
        query: User's policy question
        merchant_id: Merchant ID
    
    Returns:
        JSON string with policy information
    """
    try:
        print(f"📋 Policy search: '{query}' for merchant {merchant_id}")
        
        results = vector_service.search_policies_by_store(
            query=query,
            store_id=merchant_id,
            k=3
        )
        
        if not results:
            return json.dumps({
                "found": False,
                "message": "Không tìm thấy thông tin chính sách liên quan."
            }, ensure_ascii=False)
        
        policies = []
        for doc in results:
            metadata = doc.metadata
            policies.append({
                "policy_type": metadata.get("policy_type", ""),
                "title": metadata.get("title", ""),
                "content": doc.page_content,
                "source_id": metadata.get("source_id", "")
            })
        
        return json.dumps({
            "found": True,
            "count": len(policies),
            "policies": policies
        }, ensure_ascii=False)
        
    except Exception as e:
        print(f"❌ Policy search error: {e}")
        return json.dumps({
            "found": False,
            "error": str(e)
        }, ensure_ascii=False)


# Export tools
hybrid_tools = [
    hybrid_product_search,
    get_product_price_and_stock,
    search_policy
]
