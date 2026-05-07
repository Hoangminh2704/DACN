"""
Policy Sync Service
Sync manual policies from database (ShopPolicy table) to Qdrant for AI search
"""
import os
import sys
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

from typing import Dict, Any
from qdrant_client import QdrantClient
from qdrant_client.models import PointStruct, Filter, FieldCondition, MatchValue
from langchain_community.embeddings import HuggingFaceEmbeddings
from config.settings import settings


class PolicySyncService:
    def __init__(self):
        self.embeddings = HuggingFaceEmbeddings(
            model_name=settings.EMBEDDING_MODEL,
            model_kwargs={'device': 'cpu'}
        )
        self.qdrant_client = QdrantClient(
            url=settings.QDRANT_URL,
            api_key=settings.QDRANT_API_KEY
        )
        self.collection_name = settings.QDRANT_COLLECTION_NAME
    
    async def sync_policy_to_vector_db(
        self,
        policy_id: str,
        store_id: str,
        policy_type: str,
        title: str,
        content: str,
        description: str = None
    ) -> Dict[str, Any]:
        """
        Sync a single policy to Qdrant vector DB
        
        Args:
            policy_id: Policy ID from database
            store_id: Store ID
            policy_type: Type of policy (return, warranty, etc.)
            title: Policy title
            content: Full policy content
            description: Optional description
            
        Returns:
            Dict with sync results
        """
        try:
            # Combine title, description, and content for better search
            full_text = f"{title}\n\n"
            if description:
                full_text += f"{description}\n\n"
            full_text += content
            
            # Generate embedding
            embedding = self.embeddings.embed_query(full_text)
            
            # Prepare metadata
            metadata = {
                "store_id": store_id,
                "content_type": "policy_manual",  # Different from "document" (PDF)
                "policy_id": policy_id,
                "policy_type": policy_type,
                "title": title,
                "description": description or "",
                "text": full_text,
                "source": "database"
            }
            
            # Create point
            point = PointStruct(
                id=policy_id,  # Use policy ID as point ID
                vector=embedding,
                payload=metadata
            )
            
            # Upsert to Qdrant
            self.qdrant_client.upsert(
                collection_name=self.collection_name,
                points=[point]
            )
            
            print(f"✅ Synced policy '{title}' to Qdrant (store: {store_id})")
            
            return {
                "success": True,
                "policy_id": policy_id,
                "message": "Policy synced to vector DB"
            }
            
        except Exception as e:
            print(f"❌ Error syncing policy: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }
    
    async def delete_policy_from_vector_db(self, policy_id: str, store_id: str):
        """Delete policy from Qdrant"""
        try:
            self.qdrant_client.delete(
                collection_name=self.collection_name,
                points_selector=Filter(
                    must=[
                        FieldCondition(
                            key="policy_id",
                            match=MatchValue(value=policy_id)
                        ),
                        FieldCondition(
                            key="store_id",
                            match=MatchValue(value=store_id)
                        )
                    ]
                )
            )
            print(f"✅ Deleted policy {policy_id} from Qdrant")
            return True
        except Exception as e:
            print(f"❌ Error deleting policy: {str(e)}")
            return False


# Global instance
policy_sync_service = PolicySyncService()
