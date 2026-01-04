"""
Qdrant Vector Service for Chatbot
Queries products from Qdrant Vector DB (synced by Node.js backend)
"""
import os
from typing import List, Dict, Any, Optional
from qdrant_client import QdrantClient
from qdrant_client.models import Filter, FieldCondition, MatchValue
from langchain_openai import OpenAIEmbeddings

# Configuration
QDRANT_URL = os.getenv("QDRANT_URL", "http://localhost:6333")
COLLECTION_NAME = "products"


class QdrantService:
    """Service to query products from Qdrant Vector DB"""
    
    def __init__(self):
        self.client = QdrantClient(url=QDRANT_URL)
        self.embeddings = OpenAIEmbeddings(model="text-embedding-3-small")
        print(f"✅ QdrantService initialized (URL: {QDRANT_URL})")
    
    def similarity_search_by_store(
        self, 
        query: str, 
        store_id: str, 
        k: int = 5
    ) -> List[Dict[str, Any]]:
        """
        Search products in Qdrant filtered by store_id
        
        Args:
            query: Search query text
            store_id: Store ID for multi-tenancy filtering
            k: Number of results to return
            
        Returns:
            List of product dicts with metadata
        """
        try:
            print(f"🔍 Qdrant search: '{query}' for store {store_id}")
            
            # Generate embedding for query
            query_embedding = self.embeddings.embed_query(query)
            
            # Search in Qdrant with store_id filter using query_points
            results = self.client.query_points(
                collection_name=COLLECTION_NAME,
                query=query_embedding,
                limit=k,
                query_filter=Filter(
                    must=[
                        FieldCondition(
                            key="store_id",
                            match=MatchValue(value=store_id)
                        )
                    ]
                ),
                with_payload=True
            )
            
            print(f"✅ Qdrant found {len(results.points)} products")
            
            # Convert to list of dicts matching expected format
            products = []
            for point in results.points:
                payload = point.payload or {}
                products.append({
                    "id": str(payload.get("product_id", "")),
                    "name": payload.get("name", ""),
                    "description": payload.get("description", ""),
                    "price": payload.get("price", 0),
                    "category": payload.get("category", ""),
                    "image_url": payload.get("image_url", ""),
                    "stock_status": payload.get("stock_status", "IN_STOCK"),
                    "score": point.score,
                    "source": "qdrant"
                })
            
            return products
            
        except Exception as e:
            print(f"❌ Qdrant search error: {e}")
            return []
    
    def check_collection_exists(self) -> bool:
        """Check if products collection exists in Qdrant"""
        try:
            collections = self.client.get_collections()
            exists = any(c.name == COLLECTION_NAME for c in collections.collections)
            print(f"📊 Qdrant collection '{COLLECTION_NAME}' exists: {exists}")
            return exists
        except Exception as e:
            print(f"❌ Qdrant connection error: {e}")
            return False
    
    def get_collection_count(self, store_id: Optional[str] = None) -> int:
        """Get number of products in collection (optionally filtered by store)"""
        try:
            if store_id:
                result = self.client.count(
                    collection_name=COLLECTION_NAME,
                    count_filter=Filter(
                        must=[
                            FieldCondition(
                                key="store_id",
                                match=MatchValue(value=store_id)
                            )
                        ]
                    )
                )
            else:
                result = self.client.count(collection_name=COLLECTION_NAME)
            return result.count
        except Exception as e:
            print(f"❌ Qdrant count error: {e}")
            return 0


# Singleton instance
qdrant_service = QdrantService()
