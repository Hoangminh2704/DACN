from langchain_openai import OpenAIEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_core.retrievers import BaseRetriever
from typing import Optional
import sys
import os

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from config.settings import settings

class VectorStoreService:
    """Quản lý vector store và retrievers"""
    
    def __init__(self):
        self.embeddings = OpenAIEmbeddings()
        self.vector_db: Optional[Chroma] = None
        self.policy_db: Optional[Chroma] = None
        self._initialize()
    
    def _initialize(self):
        """Khởi tạo vector stores"""
        try:
            # Main vector store (products)
            self.vector_db = Chroma(
                persist_directory=settings.VECTOR_STORE_DIR,
                embedding_function=self.embeddings
            )
            print("✓ Đã tải Vector Store sản phẩm thành công.")
        except Exception as e:
            print(f"❌ Lỗi khi tải Vector Store: {e}")
            raise
        
        # Policy vector store
        try:
            self.policy_db = Chroma(
                persist_directory=settings.VECTOR_STORE_DIR,
                embedding_function=self.embeddings,
                collection_name=settings.POLICY_COLLECTION_NAME
            )
            print(f"✓ Đã tải Policy Vector Store: {settings.POLICY_COLLECTION_NAME}")
        except Exception as e:
            print(f"⚠ Không tìm thấy Policy collection: {e}")
            self.policy_db = None
    
    def get_product_retriever(self) -> BaseRetriever:
        """Trả về retriever cho sản phẩm"""
        if not self.vector_db:
            raise ValueError("Vector DB chưa được khởi tạo")
        return self.vector_db.as_retriever(search_kwargs={'k': settings.RETRIEVER_K})
    
    def get_policy_retriever(self) -> Optional[BaseRetriever]:
        """Trả về retriever cho policy (nếu có)"""
        if self.policy_db:
            return self.policy_db.as_retriever(search_kwargs={'k': settings.RETRIEVER_K})
        return None
    
    def similarity_search(self, query: str, k: int = 10):
        """Tìm kiếm semantic trong vector store"""
        if not self.vector_db:
            raise ValueError("Vector DB chưa được khởi tạo")
        return self.vector_db.similarity_search(query, k=k)

# Singleton instance
vector_service = VectorStoreService()
