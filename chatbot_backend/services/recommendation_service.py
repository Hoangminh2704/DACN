"""
Recommendation Service
Handles the full recommendation RAG pipeline:
  1. Call LoRA engine (ngrok) to get keyword suggestions from user profile
  2. Embed keywords via OpenAI text-embedding-3-small
  3. Search Qdrant shared vector DB for matching products
  4. Return ranked product list

Qdrant is shared with the Node.js backend (both use collection "products").
Node.js is responsible ONLY for embedding/upserting products on CRUD.
This service is responsible ONLY for retrieval based on LoRA keywords.
"""
import os
import httpx
from typing import List, Dict, Any, Optional

from qdrant_client import QdrantClient

# ── Configuration ──────────────────────────────────────────────────────────
QDRANT_URL = os.getenv("QDRANT_URL", "http://localhost:6333")
QDRANT_API_KEY = os.getenv("QDRANT_API_KEY")
QDRANT_COLLECTION = "products"
EMBEDDING_MODEL = "text-embedding-3-small"
LORA_ENGINE_URL = os.getenv("LORA_ENGINE_URL", "http://localhost:8000")
# ─────────────────────────────────────────────────────────────────────────────


class RecommendationService:
    def __init__(self):
        self.qdrant = QdrantClient(
            url=QDRANT_URL,
            api_key=QDRANT_API_KEY,
        )
        self.embeddings_model = EMBEDDING_MODEL
        print(
            "[RecommendationService] Initialized — "
            f"Qdrant: {QDRANT_URL}, Collection: '{QDRANT_COLLECTION}', "
            f"Embedding: {EMBEDDING_MODEL}, LoRA: {LORA_ENGINE_URL}"
        )

    # ── Qdrant collection verification ────────────────────────────────────────

    def _verify_collection(self) -> bool:
        """Verify the collection exists by name only."""
        try:
            collections = self.qdrant.get_collections()
            collection_names = [c.name for c in collections.collections]
            print(f"[RecommendationService] Available collections: {collection_names}")

            if QDRANT_COLLECTION not in collection_names:
                print(f"[RecommendationService] ❌ Collection '{QDRANT_COLLECTION}' NOT FOUND in Qdrant!")
                return False

            print(f"[RecommendationService] ✅ Collection '{QDRANT_COLLECTION}' verified.")
            return True
        except Exception as e:
            print(f"[RecommendationService] ❌ Failed to verify collection: {e}")
            return False

    # ── OpenAI embedding ────────────────────────────────────────────────────

    def _embed_keywords(self, text: str) -> List[float]:
        """
        Embed text using OpenAI text-embedding-3-small.
        Returns the embedding vector.
        """
        try:
            from langchain_openai import OpenAIEmbeddings
            embeddings = OpenAIEmbeddings(model=self.embeddings_model)
            vector = embeddings.embed_query(text)
            print(f"[RecommendationService] ✅ Embedded text ({len(text)} chars) → vector[{len(vector)}]")
            return vector
        except Exception as e:
            print(f"[RecommendationService] ❌ Embedding Error: {e}")
            import traceback
            traceback.print_exc()
            raise

    # ── LoRA keyword extraction ───────────────────────────────────────────────

    async def get_lora_keywords(
        self,
        userId: str,
        occupation: str,
        interests: str,
        recentKeywords: List[str],
    ) -> List[str]:
        """
        Call the LoRA fine-tuned model (served at LORA_ENGINE_URL via ngrok)
        to generate product keyword suggestions based on user profile.
        """
        payload = {
            "userId": userId,
            "occupation": occupation,
            "interests": interests,
            "recentKeywords": recentKeywords,
        }

        print(
            "[RecommendationService] LoRA payload: "
            f"userId={userId}, occupation={occupation}, "
            f"interests={str(interests)[:120]}, recentKeywords={recentKeywords}"
        )

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.post(LORA_ENGINE_URL, json=payload)
                resp.raise_for_status()
                data = resp.json()

            keywords = data.get("keywords") or []
            cleaned = self._clean_keywords(keywords)
            print(f"[RecommendationService] LoRA returned {len(cleaned)} keywords: {cleaned}")
            return cleaned
        except httpx.TimeoutException:
            print("[RecommendationService] ⚠️ LoRA timeout — falling back to interests as keywords")
            return self._interests_to_keywords(interests)
        except httpx.HTTPStatusError as e:
            print(f"[RecommendationService] ⚠️ LoRA HTTP error {e.response.status_code}: {e.response.text[:200]}")
            return []
        except Exception as e:
            print(f"[RecommendationService] ⚠️ LoRA error: {e}")
            return []

    def _clean_keywords(self, keywords: List[str]) -> List[str]:
        """Remove noise keywords (occupation tags, preference tags, etc.)."""
        noise_prefixes = (
            "nghề nghiệp",
            "sở thích",
            "sinh viên",
            "nhân viên",
            "freelancer",
            "túi",
            "nghề",
        )
        cleaned = []
        for kw in keywords:
            if not kw or len(kw.strip()) < 3:
                continue
            lower = kw.lower().strip()
            if any(lower.startswith(p) for p in noise_prefixes):
                continue
            cleaned.append(kw.strip())
        return cleaned

    def _interests_to_keywords(self, interests: str) -> List[str]:
        """Fallback: convert interests string to keyword list."""
        return [kw.strip() for kw in interests.replace(",", " ").split() if kw.strip()]

    # ── RAG search in Qdrant ────────────────────────────────────────────────

    async def recommend(
        self,
        userId: str,
        occupation: str,
        interests: str,
        recentKeywords: List[str],
        storeId: str,
        excludeIds: Optional[List[int]] = None,
        limit: int = 20,
    ) -> Dict[str, Any]:
        """
        Full recommendation pipeline:

        1. Get keywords from LoRA engine
        2. Embed and search Qdrant (shared "products" collection)
        3. Return products ranked by vector similarity
        """
        exclude_set = set(excludeIds or [])

        # Step 1: LoRA keywords
        print(f"[RecommendationService] === recommend() start — userId={userId}, storeId={storeId}, limit={limit} ===")
        keywords = await self.get_lora_keywords(userId, occupation, interests, recentKeywords)

        if not keywords:
            print("[RecommendationService] No keywords — returning empty recommendation")
            return {
                "keywords": [],
                "products": [],
                "total": 0,
                "source": "none",
                "isPersonalized": False,
            }

        # Step 2: Embed combined keywords
        combined_query = ". ".join(keywords)
        print(f"[RecommendationService] Step 2 — embedding query: '{combined_query}'")
        query_embedding: List[float]
        try:
            query_embedding = self._embed_keywords(combined_query)
        except Exception as e:
            print(f"[RecommendationService] ❌ Embedding Error: {e}")
            return {
                "keywords": keywords,
                "products": [],
                "total": 0,
                "source": f"embed_error:{str(e)}",
                "isPersonalized": False,
            }

        # Step 3: Search Qdrant
        print(f"[RecommendationService] Step 3 — searching Qdrant collection '{QDRANT_COLLECTION}' with filter store_id={storeId}")
        results: List[Any] = []
        try:
            # Verify collection exists first
            if not self._verify_collection():
                raise RuntimeError(
                    f"Collection '{QDRANT_COLLECTION}' not found in Qdrant at {QDRANT_URL}. "
                    f"Make sure the Node.js backend has synced products first."
                )

            # Search with a single query vector
            results = self.qdrant.search(
                collection_name=QDRANT_COLLECTION,
                query_vector=query_embedding,
                limit=limit + len(exclude_set),
                score_threshold=0.3,
                query_filter={
                    "must": [
                        {
                            "key": "store_id",
                            "match": {"value": storeId},
                        }
                    ]
                },
                with_payload=True,
                with_vectors=False,
            )

            print(f"[RecommendationService] ✅ Qdrant search returned {len(results)} raw results")

        except Exception as e:
            error_msg = str(e)
            print(f"[RecommendationService] ❌ Qdrant Search Error: {error_msg}")
            import traceback
            traceback.print_exc()

            # Provide actionable hints based on common error patterns
            hint = ""
            if "Connection" in error_msg or "connect" in error_msg.lower():
                hint = " — Is Qdrant running? Check QDRANT_URL in .env (currently: " + QDRANT_URL + ")"
            elif "not found" in error_msg.lower() or "does not exist" in error_msg.lower():
                hint = " — Run the Node.js backend to sync products to Qdrant first."
            elif "unauthorized" in error_msg.lower() or "api" in error_msg.lower():
                hint = " — Check QDRANT_API_KEY in .env."

            return {
                "keywords": keywords,
                "products": [],
                "total": 0,
                "source": f"qdrant_error:{error_msg}{hint}",
                "isPersonalized": False,
            }

        # Step 4: Map results to product dicts
        matched: List[Dict[str, Any]] = []
        for point in results:
            payload = point.payload or {}
            pid = int(payload.get("product_id", 0))
            if pid in exclude_set or pid == 0:
                continue

            matched.append({
                "score": round(point.score, 4),
                "id": pid,
                "productName": payload.get("name", ""),
                "category": payload.get("category", ""),
                "price": payload.get("price", 0),
                "imageUrl": payload.get("image_url") or payload.get("imageUrl", ""),
                "description": payload.get("description", ""),
                "stockStatus": payload.get("stock_status", "IN_STOCK"),
                "oldPrice": payload.get("old_price") or None,
                "quantity": payload.get("quantity", 0),
                "link": payload.get("link") or None,
                "ratingRate": payload.get("rating_rate") or None,
                "ratingCount": payload.get("rating_count") or None,
            })

            if len(matched) >= limit:
                break

        print(f"[RecommendationService] ✅ RAG matched {len(matched)} products: "
              f"{[p['productName'] for p in matched[:3]]}")
        print(f"[RecommendationService] === recommend() done ===")

        return {
            "keywords": keywords,
            "products": matched,
            "total": len(matched),
            "source": "ai_personalized",
            "isPersonalized": True,
        }


# Singleton instance
recommendation_service = RecommendationService()
