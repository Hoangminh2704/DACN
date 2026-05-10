from langchain_openai import OpenAIEmbeddings
# from langchain_community.vectorstores import Chroma
from langchain_core.retrievers import BaseRetriever
from langchain_core.documents import Document
from langchain_chroma import Chroma
from typing import Optional, List, Dict, Any
import sys
import os
from datetime import datetime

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
                embedding_function=self.embeddings,
                collection_name="products"  # Collection name cho products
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
                collection_name="shop_policies"  # Collection riêng cho policies
            )
            print(f"✓ Đã tải Policy Vector Store: shop_policies")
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
    
    def similarity_search(self, query: str, k: int = 10, category: Optional[str] = None):
        """Tìm kiếm semantic trong vector store"""
        if not self.vector_db:
            raise ValueError("Vector DB chưa được khởi tạo")
        # Allow optional category filter across all stores
        if category:
            try:
                return self.vector_db.similarity_search(query, k=k, filter={"category": category})
            except Exception as e:
                print(f"⚠️ similarity_search with category filter failed: {e}")
                # fallback to unfiltered search
        return self.vector_db.similarity_search(query, k=k)
    
    def similarity_search_by_store(self, query: str, store_id: str, k: int = 10, category: Optional[str] = None) -> List:
        """
        Tìm kiếm semantic CHỈ trong 1 shop cụ thể
        
        Args:
            query: Câu truy vấn
            store_id: ID của shop
            k: Số lượng kết quả
        
        Returns:
            List của Documents với metadata filtered by storeId
        """
        if not self.vector_db:
            raise ValueError("Vector DB chưa được khởi tạo")
        
        # ChromaDB filter by metadata (merchant + optional category)
        # When filtering on multiple fields, Chroma expects a logical operator.
        filt = {"merchant_id": store_id}
        if category:
            filt = {
                "$and": [
                    {"merchant_id": {"$eq": store_id}},
                    {"category": {"$eq": category}},
                ]
            }

        try:
            results = self.vector_db.similarity_search(
                query,
                k=k,
                filter=filt
            )
        except Exception as e:
            print(f"⚠️ similarity_search_by_store with filter failed: {e}")
            # fallback to unfiltered store-limited search
            results = self.vector_db.similarity_search(query, k=k, filter={"merchant_id": store_id})
        return results
    
    def search_policies_by_store(self, query: str, store_id: str, k: int = 5) -> List:
        """
        Tìm kiếm policies của 1 shop cụ thể
        
        Args:
            query: Câu truy vấn về policy
            store_id: ID của shop
            k: Số lượng kết quả
        
        Returns:
            List của policy Documents
        """
        if not self.policy_db:
            print("⚠️  Policy DB chưa được khởi tạo")
            return []
        
        try:
            results = self.policy_db.similarity_search(
                query,
                k=k,
                filter={"merchant_id": store_id}  # ◄─── Filter policies theo merchant
            )
            return results
        except Exception as e:
            print(f"❌ Lỗi khi search policies: {e}")
            return []
    
    # ========================================
    # INDEXING METHODS - Multi-merchant support
    # ========================================
    
    def index_product(
        self,
        merchant_id: str,
        product_id: str,
        product_data: Dict[str, Any]
    ) -> bool:
        """
        Index hoặc update một product vào vector store
        
        CHỈ INDEX DATA TĨNH:
        - productName, category, description
        - attributes (thông số kỹ thuật, chất liệu, etc.)
        
        KHÔNG INDEX DATA ĐỘNG (price, quantity, stockStatus, variants)
        -> Data này sẽ được query realtime từ DB
        
        Args:
            merchant_id: Merchant ID
            product_id: Product ID
            product_data: Dict chứa productName, category, description, attributes
            
        Returns:
            True nếu thành công
        """
        try:
            # Xóa vectors cũ của product này (nếu có)
            self.delete_vectors_by_source(merchant_id, "PRODUCT", product_id)
            
            # Tạo text content từ STATIC data only
            text_parts = []
            
            if product_data.get("productName"):
                text_parts.append(f"Sản phẩm: {product_data['productName']}")
            
            if product_data.get("category"):
                text_parts.append(f"Danh mục: {product_data['category']}")
            
            # Description - STATIC content
            if product_data.get("description"):
                text_parts.append(f"Mô tả: {product_data['description']}")
            
            # Attributes - STATIC specs (không phải price/stock)
            if product_data.get("attributes"):
                attrs = product_data["attributes"]
                if isinstance(attrs, dict):
                    for key, value in attrs.items():
                        # Skip dynamic fields
                        if key.lower() not in ['price', 'stock', 'quantity', 'discount']:
                            text_parts.append(f"{key}: {value}")
            
            if not text_parts:
                print(f"⚠️  No static content to index for product {product_id}")
                return False
            
            text_content = "\n".join(text_parts)
            
            # Metadata - CHỈ static info
            metadata = {
                "merchant_id": merchant_id,
                "source_type": "PRODUCT",
                "source_id": product_id,
                "product_name": product_data.get("productName", ""),
                "category": product_data.get("category", ""),
                "version": product_data.get("version", 1),
                "updated_at": datetime.utcnow().isoformat(),
                # NOTE: Không lưu price, quantity, stockStatus vào metadata
                # Vì data này sẽ stale và phải query realtime
            }
            
            # Add to vector store
            self.vector_db.add_texts(
                texts=[text_content],
                metadatas=[metadata]
            )
            
            print(f"✅ Indexed product {product_id} (STATIC data only) for merchant {merchant_id}")
            return True
            
        except Exception as e:
            print(f"❌ Failed to index product {product_id}: {e}")
            return False
    
    def index_policy_chunks(
        self,
        merchant_id: str,
        policy_id: str,
        chunks: List[str],
        base_metadata: Dict[str, Any]
    ) -> bool:
        """
        Index các chunks của một policy PDF
        
        Args:
            merchant_id: Merchant ID
            policy_id: Policy ID
            chunks: List of text chunks
            base_metadata: Base metadata (policy_type, title, etc.)
            
        Returns:
            True nếu thành công
        """
        try:
            # Xóa vectors cũ của policy này (nếu có)
            self.delete_vectors_by_source(merchant_id, "POLICY_PDF", policy_id)
            
            if not chunks:
                print(f"⚠️  No chunks to index for policy {policy_id}")
                return True
            
            # Prepare texts và metadatas
            texts = chunks
            metadatas = []
            
            for idx, chunk in enumerate(chunks):
                metadata = {
                    **base_metadata,
                    "merchant_id": merchant_id,
                    "source_type": "POLICY_PDF",
                    "source_id": policy_id,
                    "chunk_index": idx,
                    "updated_at": datetime.utcnow().isoformat()
                }
                metadatas.append(metadata)
            
            # Add to policy vector store
            if not self.policy_db:
                # Initialize policy_db if not exists
                self.policy_db = Chroma(
                    persist_directory=settings.VECTOR_STORE_DIR,
                    embedding_function=self.embeddings,
                    collection_name="shop_policies"
                )
            
            self.policy_db.add_texts(
                texts=texts,
                metadatas=metadatas
            )
            
            print(f"✅ Indexed {len(chunks)} chunks for policy {policy_id} (merchant {merchant_id})")
            return True
            
        except Exception as e:
            print(f"❌ Failed to index policy {policy_id}: {e}")
            return False
    
    def delete_vectors_by_source(
        self,
        merchant_id: str,
        source_type: str,
        source_id: str
    ) -> bool:
        """
        Xóa tất cả vectors của một source cụ thể
        
        Args:
            merchant_id: Merchant ID
            source_type: "PRODUCT" hoặc "POLICY_PDF"
            source_id: Product ID hoặc Policy ID
            
        Returns:
            True nếu thành công
        """
        try:
            # Chọn đúng vector store
            if source_type == "PRODUCT":
                db = self.vector_db
            elif source_type == "POLICY_PDF":
                db = self.policy_db
            else:
                print(f"❌ Unknown source_type: {source_type}")
                return False
            
            if not db:
                print(f"⚠️  Vector store for {source_type} not initialized")
                return False
            
            # ChromaDB: Get IDs matching filter, then delete
            # ChromaDB requires $and operator for multiple conditions
            try:
                results = db.get(
                    where={
                        "$and": [
                            {"merchant_id": {"$eq": merchant_id}},
                            {"source_type": {"$eq": source_type}},
                            {"source_id": {"$eq": source_id}}
                        ]
                    }
                )
            except Exception as filter_error:
                # Fallback: Try without filter, get all and filter manually
                print(f"⚠️  Filter failed, trying alternative approach: {filter_error}")
                all_results = db.get()
                if not all_results or not all_results.get("ids"):
                    print(f"ℹ️  No vectors found for {source_type} {source_id}")
                    return True
                
                # Manual filter
                ids_to_delete = []
                metadatas = all_results.get("metadatas", [])
                ids = all_results.get("ids", [])
                
                for idx, metadata in enumerate(metadatas):
                    if (metadata.get("merchant_id") == merchant_id and 
                        metadata.get("source_type") == source_type and 
                        metadata.get("source_id") == source_id):
                        ids_to_delete.append(ids[idx])
                
                if ids_to_delete:
                    db.delete(ids=ids_to_delete)
                    print(f"✅ Deleted {len(ids_to_delete)} vectors for {source_type} {source_id}")
                else:
                    print(f"ℹ️  No vectors found for {source_type} {source_id}")
                
                return True
            
            if results and results.get("ids"):
                ids_to_delete = results["ids"]
                db.delete(ids=ids_to_delete)
                print(f"✅ Deleted {len(ids_to_delete)} vectors for {source_type} {source_id}")
            else:
                print(f"ℹ️  No vectors found for {source_type} {source_id}")
            
            return True
            
        except Exception as e:
            print(f"❌ Failed to delete vectors: {e}")
            return False
    
    def delete_all_merchant_data(self, merchant_id: str) -> bool:
        """
        Xóa TẤT CẢ dữ liệu của một merchant (cẩn thận!)
        
        Args:
            merchant_id: Merchant ID
            
        Returns:
            True nếu thành công
        """
        try:
            # Delete products
            try:
                product_results = self.vector_db.get(
                    where={"merchant_id": {"$eq": merchant_id}}
                )
            except:
                # Fallback: get all and filter manually
                product_results = self.vector_db.get()
                if product_results and product_results.get("ids"):
                    ids_to_delete = []
                    metadatas = product_results.get("metadatas", [])
                    ids = product_results.get("ids", [])
                    for idx, metadata in enumerate(metadatas):
                        if metadata.get("merchant_id") == merchant_id:
                            ids_to_delete.append(ids[idx])
                    product_results = {"ids": ids_to_delete}
                else:
                    product_results = {"ids": []}
            
            if product_results and product_results.get("ids"):
                self.vector_db.delete(ids=product_results["ids"])
                print(f"✅ Deleted {len(product_results['ids'])} product vectors for merchant {merchant_id}")
            
            # Delete policies
            if self.policy_db:
                try:
                    policy_results = self.policy_db.get(
                        where={"merchant_id": {"$eq": merchant_id}}
                    )
                except:
                    # Fallback: get all and filter manually
                    policy_results = self.policy_db.get()
                    if policy_results and policy_results.get("ids"):
                        ids_to_delete = []
                        metadatas = policy_results.get("metadatas", [])
                        ids = policy_results.get("ids", [])
                        for idx, metadata in enumerate(metadatas):
                            if metadata.get("merchant_id") == merchant_id:
                                ids_to_delete.append(ids[idx])
                        policy_results = {"ids": ids_to_delete}
                    else:
                        policy_results = {"ids": []}
                
                if policy_results and policy_results.get("ids"):
                    self.policy_db.delete(ids=policy_results["ids"])
                    print(f"✅ Deleted {len(policy_results['ids'])} policy vectors for merchant {merchant_id}")
            
            return True
            
        except Exception as e:
            print(f"❌ Failed to delete merchant data: {e}")
            return False

# Singleton instance
vector_service = VectorStoreService()
