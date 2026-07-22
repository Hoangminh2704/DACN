"""
Vision Service - Image Search using GPT-4o Vision
Analyzes uploaded images to find matching products in the store
"""
import base64
import json
import re
from typing import Optional, List, Dict, Any
from langchain_openai import ChatOpenAI
from config.settings import settings
from services.product_service import product_service

# GPT-4o Vision model
vision_llm = ChatOpenAI(
    model="gpt-4o",  # GPT-4o has vision capabilities
    temperature=0.1,
    max_tokens=500
)


def _normalize_text(value: Optional[str]) -> str:
    return (value or "").strip().lower()


def _category_matches(product_category: Optional[str], detected_category: Optional[str], product_name: str = "", product_desc: str = "") -> bool:
    detected_tokens = {token for token in _normalize_text(detected_category).replace("-", " ").split() if len(token) > 1}
    if not detected_tokens:
        return False

    haystack_tokens = {
        token
        for token in f"{_normalize_text(product_category)} {product_name} {product_desc}".replace("-", " ").lower().split()
        if len(token) > 1
    }

    if detected_tokens.intersection(haystack_tokens):
        return True

    haystack = f"{_normalize_text(product_category)} {product_name.lower()} {product_desc.lower()}"
    return _normalize_text(detected_category) in haystack


def extract_image_description(image_base64: str, query: Optional[str] = None) -> Dict[str, Any]:
    """
    Use GPT-4o Vision to analyze image and extract product characteristics.
    
    Returns:
        {
            "description": "iPhone 15 Pro Max, silver color, 256GB",
            "category": "smartphone",
            "keywords": ["iPhone", "Apple", "smartphone", "phone"],
            "raw_analysis": "..."
        }
    """
    user_query = query or "Phân tích sản phẩm trong ảnh này"
    
    prompt = f"""Bạn là chuyên gia phân tích sản phẩm. Hãy phân tích ảnh được gửi kèm và trả lời câu hỏi: "{user_query}"

Hãy trích xuất THÔNG TIN CHI TIẾT về sản phẩm trong ảnh:

1. **Mô tả sản phẩm**: Mô tả ngắn gọn sản phẩm (tên, hãng, model, màu sắc, kích thước/dung lượng nếu có)
2. **Danh mục**: Loại sản phẩm (ví dụ: smartphone, laptop, tablet, accessories, clothing, v.v.)
3. **Từ khóa tìm kiếm**: 5-10 từ khóa quan trọng để tìm sản phẩm tương tự
4. **Đặc điểm nổi bật**: Các đặc điểm quan trọng (màu sắc, kích thước, kiểu dáng, chất liệu)

Trả lời theo format JSON:
{{
    "description": "Mô tả sản phẩm ngắn gọn",
    "category": "danh_mục_sản_phẩm",
    "keywords": ["từ_khóa1", "từ_khóa2", ...],
    "features": ["đặc_điểm1", "đặc_điểm2", ...]
}}

CHỈ trả lời JSON, không giải thích thêm."""

    # Prepare image data for GPT-4o
    image_data = image_base64
    if image_base64.startswith("data:image"):
        # Extract base64 part from data URL
        image_data = image_base64.split(",", 1)[1]
    
    try:
        response = vision_llm.invoke([
            {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": prompt
                    },
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": f"data:image/jpeg;base64,{image_data}",
                            "detail": "high"  # High resolution for better analysis
                        }
                    }
                ]
            }
        ])
        
        # Parse JSON response
        content = response.content.strip()
        
        # Try to extract JSON from the response
        if content.startswith("```"):
            # Remove markdown code blocks
            content = re.sub(r"```json\n?", "", content)
            content = re.sub(r"```\n?", "", content)
        
        result = json.loads(content.strip())
        return result
        
    except json.JSONDecodeError as e:
        print(f"❌ JSON parse error: {e}")
        # Try to extract meaningful keywords anyway
        return {
            "description": content[:200] if content else "Không phân tích được ảnh",
            "category": "general",
            "keywords": query.split() if query else [],
            "features": []
        }
    except Exception as e:
        print(f"❌ Vision analysis error: {e}")
        return {
            "description": f"Lỗi khi phân tích ảnh: {str(e)}",
            "category": "error",
            "keywords": [],
            "features": []
        }


def search_products_by_image(
    image_base64: str,
    query: Optional[str] = None,
    merchant_id: Optional[str] = None,
    limit: int = 10
) -> Dict[str, Any]:
    """
    Main function: Analyze image and search for matching products.
    
    Args:
        image_base64: Base64 encoded image (with or without data URL prefix)
        query: Optional text query to refine search
        merchant_id: Store/Merchant ID for filtering products
        limit: Maximum number of results
        
    Returns:
        {
            "success": True/False,
            "results": [...],
            "analysis": {...},
            "warning": "..." (if any)
        }
    """
    print(f"\n🔍 Image Search starting...")
    print(f"   Merchant: {merchant_id or 'all'}")
    print(f"   Query: {query or 'none'}")
    
    try:
        # Step 1: Analyze image with GPT-4o Vision
        print("   📸 Analyzing image with GPT-4o Vision...")
        analysis = extract_image_description(image_base64, query)
        print(f"   ✅ Analysis: {analysis.get('description', 'N/A')}")
        
        # Step 2: Build search query from analysis
        search_keywords = analysis.get("keywords", [])
        
        if query:
            # Combine image analysis with user query
            search_query = f"{query} {' '.join(search_keywords[:5])}"
        else:
            # Use only image analysis keywords
            search_query = " ".join(search_keywords[:5])
        
        if not search_query.strip():
            search_query = analysis.get("description", "")
        
        print(f"   🔎 Search query: {search_query}")
        
        # Step 3: Search products using hybrid search (pass detected category to improve precision)
        detected_category = analysis.get("category") if isinstance(analysis, dict) else None
        search_results = product_service.search_products(
            query=search_query,
            limit=limit,
            store_id=merchant_id,
            category=detected_category,
        )
        
        products = search_results.get("products", [])
        total = search_results.get("total", 0)

        print(f"   📦 Found {total} products")

        # Step 4: Build response
        detected_category = analysis.get("category") if isinstance(analysis, dict) else None
        exact_matches = []
        fallback_matches = []

        for product in products:
            item = {
                "id": product.get("id"),
                "name": product.get("productName") or product.get("name"),
                "price": product.get("price"),
                "imageUrl": product.get("imageUrl") or product.get("image"),
                "score": product.get("relevance_score", product.get("score", 0)),
                "category": product.get("category"),
                "matched_keywords": [k for k in search_keywords if
                    (product.get("productName") or product.get("name") or "").lower().find(k.lower()) >= 0 or
                    (product.get("description") or "").lower().find(k.lower()) >= 0
                ]
            }
            fallback_matches.append(item)
            if _category_matches(product.get("category"), detected_category, item["name"] or "", product.get("description") or ""):
                exact_matches.append(item)

        exact_matches.sort(key=lambda x: x["score"], reverse=True)
        fallback_matches.sort(key=lambda x: x["score"], reverse=True)

        warning = None
        results = []

        if exact_matches:
            results = exact_matches[:2]
        elif fallback_matches:
            results = fallback_matches[:3]
            warning = (
                f"Không tìm thấy sản phẩm tương tự đúng với '{analysis.get('description', query)}'. "
                f"Mình gửi bạn một vài sản phẩm gần giống hơn bên dưới."
            )
        else:
            # Last fallback: try a broader textual search without category preference
            broad_search = product_service.search_products(
                query=search_query or analysis.get("description", ""),
                limit=max(3, limit),
                store_id=merchant_id,
                category=None,
            )
            broad_products = broad_search.get("products", [])
            for product in broad_products:
                fallback_matches.append({
                    "id": product.get("id"),
                    "name": product.get("name"),
                    "price": product.get("price"),
                    "imageUrl": product.get("imageUrl"),
                    "score": product.get("relevance_score", 0),
                    "category": product.get("category"),
                    "matched_keywords": [],
                })
            fallback_matches.sort(key=lambda x: x["score"], reverse=True)
            results = fallback_matches[:3]
            warning = (
                f"Không tìm thấy sản phẩm tương tự đúng với '{analysis.get('description', query)}'. "
                f"Mình gửi bạn một vài sản phẩm khác có thể liên quan."
            )
        
        return {
            "success": True,
            "results": results,
            "analysis": {
                "description": analysis.get("description"),
                "category": analysis.get("category"),
                "keywords": analysis.get("keywords", []),
                "features": analysis.get("features", [])
            },
            "total": len(results),
            "warning": warning
        }
        
    except Exception as e:
        print(f"❌ Image search error: {e}")
        import traceback
        traceback.print_exc()
        return {
            "success": False,
            "results": [],
            "analysis": {},
            "error": str(e),
            "total": 0
        }


# Legacy function for backward compatibility
def analyze_product_image(image_base64: str) -> Dict[str, Any]:
    """Legacy function - just analyze without searching"""
    return extract_image_description(image_base64)
