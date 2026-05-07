import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from config.settings import settings
from services.vector_service import vector_service
from services.price_service import price_service
from services.realtime_service import realtime_service


class ProductService:
    """Xử lý logic tìm kiếm và scoring sản phẩm"""

    # ── Relevance scoring thresholds ────────────────────────────────────────────
    _MIN_SCORE         = 10    # was 20 — too strict for short queries
    _GOOD_SCORE        = 25    # boost priority for high-relevance matches

    # ── Query expansion ────────────────────────────────────────────────────────
    EXPANSION_RULES: list[tuple[tuple[str, ...], str]] = [
        (("chơi game", "gaming"),         "laptop gaming hiệu năng cao card đồ họa CPU RAM chơi LOL PUBG Valorant mượt"),
        (("pin trâu", "pin lâu"),           "battery pin dung lượng cao mAh sạc nhanh"),
        (("chụp hình", "camera"),           "camera megapixel zoom chụp ảnh quay video"),
        (("mỏng nhẹ",),                    "thin light portable nhẹ di động"),
        (("văn phòng", "học tập"),         "office productivity làm việc học tập"),
        (("cà phê", "mang đi", "di động"), "portable di động nhỏ gọn"),
    ]

    @staticmethod
    def expand_query(query: str) -> str:
        """Mở rộng query với keywords liên quan."""
        query_lower = query.lower()
        extra_parts = []
        for triggers, expansion in ProductService.EXPANSION_RULES:
            if any(t in query_lower for t in triggers):
                extra_parts.append(expansion)
        if extra_parts:
            return f"{query} {' '.join(extra_parts)}"
        return query

    @staticmethod
    def _build_score_keywords(query: str) -> set[str]:
        """Build a flat keyword set from original + expanded query for fast scoring."""
        raw = (query + " " + ProductService.expand_query(query)).lower()
        tokens = raw.split()
        return {t for t in tokens if len(t) > 1}

    @staticmethod
    def calculate_relevance_score(query: str, doc_content: str, has_price_filter: bool = False) -> int:
        """Tính điểm relevance — dùng expanded query để so khớp."""
        keywords = ProductService._build_score_keywords(query)
        content  = doc_content.lower()
        score    = 0

        # Base score: mỗi keyword match
        for kw in keywords:
            if kw in content:
                score += 10

        # Bonus: category match
        if "laptop" in keywords and "laptop" in content:
            score += 20
        if "điện thoại" in keywords and ("điện thoại" in content or "smartphone" in content):
            score += 20

        # Bonus: use-case match
        if "chơi game" in keywords and "gaming" in content:
            score += 30
        if "pin trâu" in keywords and "pin" in content:
            score += 30

        if has_price_filter:
            score += 15

        return score

    @staticmethod
    def search_products(query: str, store_id: str = None, limit: int = 10):
        """
        Tìm kiếm semantic — thứ tự ưu tiên:
          1. Vector search (ChromaDB) nếu có store_id
          2. DB ILIKE fallback nếu vector returned < 3 kết quả
          3. Kết quả mới nhất nếu cả hai đều 0

        Args:
            query:    Câu truy vấn
            store_id: ID của shop (filter theo shop)
            limit:    Số lượng kết quả
        """
        # 1. Phân tích giá
        price_filters = price_service.extract_price_from_query(query)
        print(f"[Product Service] Price filters: {price_filters}")

        # 2. Mở rộng query
        expanded_query = ProductService.expand_query(query)
        print(f"[Product Service] Expanded query: '{expanded_query}'")

        # 3. Vector search (filter theo shop nếu có)
        if store_id:
            print(f"[Product Service] Vector search in store: {store_id}")
            results = vector_service.similarity_search_by_store(
                expanded_query,
                store_id=store_id,
                k=limit * 3   # fetch nhiều hơn để lọc
            )
        else:
            print("[Product Service] Vector search across all stores")
            results = vector_service.similarity_search(expanded_query, k=limit * 3)

        # 4. Deduplicate và lọc theo score
        products_dict: dict[str, dict] = {}   # id → product

        for doc in results:
            metadata    = doc.metadata
            product_id  = metadata.get("id")
            product_price = metadata.get("price", 0)

            if not product_id or str(product_id) in products_dict:
                continue

            # Filter theo giá
            if price_filters and not price_service.is_price_in_range(product_price, price_filters):
                continue

            score = ProductService.calculate_relevance_score(
                expanded_query,
                doc.page_content,
                bool(price_filters)
            )

            if score < ProductService._MIN_SCORE:
                continue

            products_dict[str(product_id)] = {
                "id":               product_id,
                "name":             metadata.get("productName", ""),
                "category":         metadata.get("category", ""),
                "price":            product_price,
                "imageUrl":         metadata.get("imageUrl", ""),
                "rating":           metadata.get("rating", 0),
                "relevance_score":  score,
                "snippet":          doc.page_content[:200],
                "_source":          "vector",
            }

        print(f"[Product Service] Vector search → {len(products_dict)} products above threshold")

        # 5. DB fallback — bổ sung khi vector search yếu
        if len(products_dict) < 3 and store_id:
            print(f"[Product Service] Vector returned {len(products_dict)} results, supplementing with DB search...")

            db_matches = realtime_service.search_products_by_name(
                merchant_id=store_id,
                search_term=query,
                limit=limit
            )

            score_kws = ProductService._build_score_keywords(query)

            for item in (db_matches or []):
                product_id = str(item["id"])
                if product_id in products_dict:
                    continue

                # Lightweight score for DB results (just keyword presence)
                name   = (item.get("productName") or "").lower()
                desc   = (item.get("description") or "").lower()
                text   = name + " " + desc
                score  = sum(10 for kw in score_kws if kw in text)
                if score < ProductService._MIN_SCORE:
                    score = ProductService._MIN_SCORE  # accept all DB matches as supplemental

                products_dict[product_id] = {
                    "id":               item["id"],
                    "name":             item.get("productName", ""),
                    "category":         item.get("category", ""),
                    "price":            item.get("price"),
                    "imageUrl":         item.get("imageUrl", ""),
                    "rating":           0,
                    "relevance_score":  score,
                    "snippet":          (item.get("description") or "")[:200],
                    "_source":          "db",
                }

            print(f"[Product Service] DB fallback → {len(products_dict)} total products")

            # 6. Last resort: return newest products if still nothing
            if len(products_dict) == 0:
                print("[Product Service] No results at all — returning newest products from store")
                latest = realtime_service.get_latest_products(merchant_id=store_id, limit=limit)
                for item in latest:
                    pid = str(item["id"])
                    products_dict[pid] = {
                        "id":              item["id"],
                        "name":            item.get("productName", ""),
                        "category":        item.get("category", ""),
                        "price":           item.get("price"),
                        "imageUrl":        item.get("imageUrl", ""),
                        "rating":          0,
                        "relevance_score": ProductService._MIN_SCORE,
                        "snippet":         (item.get("description") or "")[:200],
                        "_source":         "latest",
                    }

        # 7. Sort và trả về
        sorted_products = sorted(
            products_dict.values(),
            key=lambda x: (x["relevance_score"], x["_source"] != "db"),
            reverse=True
        )[:limit]

        # Strip internal field
        for p in sorted_products:
            p.pop("_source", None)

        return {
            "products":      sorted_products,
            "total":        len(sorted_products),
            "price_filters": price_filters,
            "store_filtered": bool(store_id)
        }

product_service = ProductService()
