"""
Document Processing Service
Handles PDF upload, text extraction, and vector embedding
"""
import os
import uuid
from pathlib import Path
from typing import List, Dict, Any
from datetime import datetime

from langchain_community.document_loaders import PyPDFLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.embeddings import HuggingFaceEmbeddings
from qdrant_client import QdrantClient
from qdrant_client.models import PointStruct

from config.settings import settings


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
        
        # Text splitter for PDFs
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            length_function=len,
            separators=["\n\n", "\n", ". ", " ", ""]
        )
        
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
        
        Args:
            file_path: Path to PDF file
            store_id: Store ID for filtering
            document_id: Unique document identifier
            document_type: Type of document (policy, catalog, guide, etc.)
            file_name: Original filename
            
        Returns:
            Dict with processing results
        """
        try:
            # 1. Load PDF
            loader = PyPDFLoader(file_path)
            pages = loader.load()
            
            if not pages:
                raise ValueError("PDF file is empty or could not be read")
            
            # 2. Split into chunks
            chunks = self.text_splitter.split_documents(pages)
            
            # 3. Prepare embeddings and metadata
            points = []
            texts = []
            
            for i, chunk in enumerate(chunks):
                # Extract page number from metadata
                page_num = chunk.metadata.get('page', i // 3 + 1)  # Estimate if not available
                
                # Prepare metadata
                metadata = {
                    "store_id": store_id,
                    "content_type": "document",
                    "document_id": document_id,
                    "document_type": document_type,
                    "file_name": file_name,
                    "page": page_num,
                    "chunk_index": i,
                    "text": chunk.page_content,
                    "indexed_at": datetime.utcnow().isoformat()
                }
                
                texts.append(chunk.page_content)
                
                # Create point for Qdrant
                point_id = str(uuid.uuid4())
                points.append({
                    "id": point_id,
                    "metadata": metadata,
                    "text": chunk.page_content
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
        """
        Delete all embeddings for a specific document
        
        Args:
            document_id: Document ID to delete
            store_id: Store ID for verification
        """
        try:
            from qdrant_client.models import Filter, FieldCondition, MatchValue
            
            # Delete points matching document_id and store_id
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
            
            # Check if collection exists
            collections = self.qdrant_client.get_collections().collections
            collection_names = [col.name for col in collections]
            
            if self.collection_name not in collection_names:
                print(f"📦 Creating Qdrant collection: {self.collection_name}")
                
                # Get embedding dimension (384 for paraphrase-multilingual-MiniLM-L12-v2)
                test_embedding = self.embeddings.embed_query("test")
                vector_size = len(test_embedding)
                
                # Create collection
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
