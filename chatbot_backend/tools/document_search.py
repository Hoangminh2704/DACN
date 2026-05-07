"""
Document Search Tool
Search through uploaded PDF documents for a specific store
"""
from langchain_core.tools import StructuredTool
from qdrant_client import QdrantClient
from qdrant_client.models import Filter, FieldCondition, MatchValue
from langchain_community.embeddings import HuggingFaceEmbeddings
from typing import List, Dict, Any

from config.settings import settings


class DocumentSearchTool:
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
    
    def search_documents(self, query: str, merchant_id: str, top_k: int = 5) -> str:
        """
        Search through store's uploaded documents (PDFs) and manual policies
        
        Args:
            query: Search query
            merchant_id: Store ID to filter documents
            top_k: Number of results to return
            
        Returns:
            Formatted string with document/policy excerpts
        """
        try:
            # Generate embedding for query
            query_vector = self.embeddings.embed_query(query)
            
            # Search in Qdrant with filters - search ALL content types for this store
            from qdrant_client.models import PointStruct, Filter, FieldCondition, MatchValue
            
            search_result = self.qdrant_client.query_points(
                collection_name=self.collection_name,
                query=query_vector,
                query_filter=Filter(
                    must=[
                        FieldCondition(
                            key="store_id",
                            match=MatchValue(value=merchant_id)
                        )
                    ]
                ),
                limit=top_k,
                with_payload=True
            )
            
            # Check if results exist
            if not search_result or not search_result.points:
                return "Không tìm thấy tài liệu hoặc chính sách liên quan trong hệ thống của shop."
            
            # Format results
            results = []
            for hit in search_result.points:
                payload = hit.payload
                content_type = payload.get("content_type", "")
                text = payload.get("text", "")
                
                if content_type == "policy_manual":
                    # Manual policy from database
                    title = payload.get("title", "Unknown")
                    policy_type = payload.get("policy_type", "policy")
                    results.append(
                        f"📋 [Shop Policy: {title}] - Type: {policy_type}\n"
                        f"Nội dung: {text[:500]}{'...' if len(text) > 500 else ''}\n"
                    )
                else:
                    # PDF document
                    file_name = payload.get("file_name", "Unknown")
                    page = payload.get("page", "?")
                    doc_type = payload.get("document_type", "document")
                    results.append(
                        f"📄 [{file_name}] (Trang {page}) - Loại: {doc_type}\n"
                        f"Nội dung: {text[:500]}{'...' if len(text) > 500 else ''}\n"
                    )
            
            return "\n".join(results)
            
        except Exception as e:
            return f"Lỗi khi tìm kiếm tài liệu: {str(e)}"


# Create tool instance
document_search_tool = DocumentSearchTool()


# Create LangChain tool
def create_document_search_tool():
    """Create document search tool for LangChain agent"""
    return StructuredTool.from_function(
        func=document_search_tool.search_documents,
        name="search_documents",
        description="""
        Tìm kiếm thông tin trong tài liệu PDF đã upload của shop.
        Sử dụng khi khách hỏi về:
        - Catalogs (danh mục sản phẩm)
        - Manuals (hướng dẫn sử dụng chi tiết)
        - Guides (sách hướng dẫn)
        - Technical documents (tài liệu kỹ thuật)
        
        Input: query (câu hỏi), merchant_id (ID shop)
        Output: Nội dung trích dẫn từ tài liệu
        """
    )
