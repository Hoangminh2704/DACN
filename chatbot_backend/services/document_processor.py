"""
Document Processing Service
Handles PDF upload, text extraction, and vector embedding
"""
import os
import uuid
from typing import List, Dict, Any
from datetime import datetime

from qdrant_client import QdrantClient
from qdrant_client.models import PointStruct
from langchain_huggingface import HuggingFaceEmbeddings
from config.settings import settings


def split_text_simple(text: str, chunk_size: int = 1000, chunk_overlap: int = 200) -> List[str]:
    """Tách text thành chunks đơn giản."""
    if not text:
        return []
    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunk = text[start:end]
        chunks.append(chunk)
        start = end - chunk_overlap
    return chunks


class DocumentProcessor:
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

        # Create collection if it doesn't exist
        self._ensure_collection_exists()

    async def process_pdf(
        self,
        file_path: str,
        store_id: str,
        document_id: str,
        document_type: str,
        file_name: str
    ) -> Dict[str, Any]:
        """
        Process PDF file: extract text, chunk, embed, and store in vector DB
        """
        try:
            # 1. Load PDF using PyPDF2
            from PyPDF2 import PdfReader

            reader = PdfReader(file_path)
            pages = []
            full_text = ""

            for i, page in enumerate(reader.pages):
                text = page.extract_text() or ""
                pages.append(text)
                full_text += text + "\n"

            if not full_text.strip():
                raise ValueError("PDF file is empty or could not be read")

            # 2. Split into chunks
            chunks = split_text_simple(full_text)

            # 3. Prepare embeddings and metadata
            points = []
            texts = []

            for i, chunk in enumerate(chunks):
                metadata = {
                    "store_id": store_id,
                    "content_type": "document",
                    "document_id": document_id,
                    "document_type": document_type,
                    "file_name": file_name,
                    "page": i // 3 + 1,
                    "chunk_index": i,
                    "text": chunk,
                    "indexed_at": datetime.utcnow().isoformat()
                }

                texts.append(chunk)

                point_id = str(uuid.uuid4())
                points.append({
                    "id": point_id,
                    "metadata": metadata,
                    "text": chunk
                })

            # 4. Generate embeddings
            embeddings = self.embeddings.embed_documents(texts)

            # 5. Upload to Qdrant
            qdrant_points = [
                PointStruct(
                    id=point["id"],
                    vector=embedding,
                    payload=point["metadata"]
                )
                for point, embedding in zip(points, embeddings)
            ]

            self.qdrant_client.upsert(
                collection_name=self.collection_name,
                points=qdrant_points
            )

            return {
                "success": True,
                "chunks_processed": len(chunks),
                "pages_processed": len(pages),
                "document_id": document_id
            }

        except Exception as e:
            print(f"Error processing PDF: {str(e)}")
            return {
                "success": False,
                "error": str(e)
            }

    async def delete_document_embeddings(self, document_id: str, store_id: str):
        """Delete all embeddings for a specific document"""
        try:
            from qdrant_client.models import Filter, FieldCondition, MatchValue

            self.qdrant_client.delete(
                collection_name=self.collection_name,
                points_selector=Filter(
                    must=[
                        FieldCondition(
                            key="document_id",
                            match=MatchValue(value=document_id)
                        ),
                        FieldCondition(
                            key="store_id",
                            match=MatchValue(value=store_id)
                        )
                    ]
                )
            )
            return True
        except Exception as e:
            print(f"Error deleting embeddings: {str(e)}")
            return False

    def _ensure_collection_exists(self):
        """Create collection if it doesn't exist"""
        try:
            from qdrant_client.models import Distance, VectorParams

            collections = self.qdrant_client.get_collections().collections
            collection_names = [col.name for col in collections]

            if self.collection_name not in collection_names:
                print(f"📦 Creating Qdrant collection: {self.collection_name}")

                test_embedding = self.embeddings.embed_query("test")
                vector_size = len(test_embedding)

                self.qdrant_client.create_collection(
                    collection_name=self.collection_name,
                    vectors_config=VectorParams(
                        size=vector_size,
                        distance=Distance.COSINE
                    )
                )
                print(f"✅ Collection created successfully with vector size: {vector_size}")
            else:
                print(f"✅ Collection {self.collection_name} already exists")

        except Exception as e:
            print(f"⚠️ Error ensuring collection exists: {str(e)}")


# Singleton instance
document_processor = DocumentProcessor()
