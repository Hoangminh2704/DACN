"""
New API endpoints for multi-merchant chatbot system
"""
from fastapi import APIRouter, HTTPException, BackgroundTasks
from typing import Optional, List, Dict, Any

from models.schemas import (
    ChatRequest,
    ChatResponse,
    SyncRequest,
    SyncResponse,
    SourceType
)
from services.sync_service import sync_service
from services.vector_service import vector_service
from agents.sales_agent import create_sales_agent_for_store
from langchain_core.messages import HumanMessage, AIMessage

# Router
router = APIRouter(prefix="/api/v2", tags=["Multi-Merchant API"])

# Chat histories per merchant
merchant_chat_histories: Dict[str, List] = {}


@router.post("/chat", response_model=ChatResponse)
async def chat_with_merchant_bot(request: ChatRequest):
    """
    Chat với AI bot của một merchant cụ thể
    
    - **merchant_id**: ID của merchant (REQUIRED)
    - **message**: Câu hỏi của user
    - **session_id**: (Optional) Chat session ID để track conversation
    """
    merchant_id = request.merchant_id
    message = request.message
    
    print(f"\n💬 [Merchant: {merchant_id}] User: {message}")
    
    try:
        # Create agent for this merchant
        agent = create_sales_agent_for_store(merchant_id)
        
        # Get chat history for this merchant
        if merchant_id not in merchant_chat_histories:
            merchant_chat_histories[merchant_id] = []
        history = merchant_chat_histories[merchant_id]
        
        # Invoke agent
        result = await agent.ainvoke({
            "input": message,
            "chat_history": history
        })
        
        answer = result.get('output', 'Không tìm thấy câu trả lời.')
        
        # Update history
        history.append(HumanMessage(content=message))
        history.append(AIMessage(content=answer))
        
        # Keep history reasonable size
        if len(history) > 20:
            history = history[-20:]
        merchant_chat_histories[merchant_id] = history
        
        # Extract sources (nếu có trong intermediate_steps)
        sources = []
        if "intermediate_steps" in result:
            for step in result["intermediate_steps"]:
                # Parse tool results to extract sources
                # (Tùy thuộc vào cấu trúc của agent)
                pass
        
        return ChatResponse(
            answer=answer,
            sources=sources,
            merchant_id=merchant_id
        )
        
    except Exception as e:
        print(f"❌ Chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/sync", response_model=SyncResponse)
async def sync_data(request: SyncRequest, background_tasks: BackgroundTasks):
    """
    Webhook endpoint để sync dữ liệu khi có CRUD operations
    
    - **merchant_id**: Merchant ID
    - **source_type**: PRODUCT hoặc POLICY_PDF
    - **action**: add, update, delete
    - **source_id**: Product ID hoặc Policy ID
    - **data**: Payload data (for add/update)
    
    Example:
    ```json
    {
        "merchant_id": "merchant_123",
        "source_type": "PRODUCT",
        "action": "update",
        "source_id": "product_456",
        "data": {
            "productName": "iPhone 15",
            "category": "Electronics",
            "price": 25000000,
            "description": "..."
        }
    }
    ```
    """
    print(f"\n🔄 Sync request: {request.action} {request.source_type} {request.source_id} (merchant: {request.merchant_id})")
    
    try:
        if request.source_type == SourceType.PRODUCT:
            job_id = await sync_service.sync_product(
                merchant_id=request.merchant_id,
                product_id=request.source_id,
                action=request.action,
                product_data=request.data
            )
        elif request.source_type == SourceType.POLICY_PDF:
            job_id = await sync_service.sync_policy(
                merchant_id=request.merchant_id,
                policy_id=request.source_id,
                action=request.action,
                policy_data=request.data
            )
        else:
            raise ValueError(f"Unknown source_type: {request.source_type}")
        
        return SyncResponse(
            success=True,
            message=f"Sync job created: {job_id}",
            job_id=job_id
        )
        
    except Exception as e:
        print(f"❌ Sync error: {e}")
        return SyncResponse(
            success=False,
            message=f"Sync failed: {str(e)}",
            job_id=None
        )


@router.get("/sync/status/{job_id}")
async def get_sync_status(job_id: str):
    """
    Check trạng thái của một sync job
    
    - **job_id**: Job ID từ sync endpoint
    """
    job = sync_service.get_job_status(job_id)
    
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    return {
        "job_id": job.id,
        "merchant_id": job.merchant_id,
        "source_type": job.source_type,
        "source_id": job.source_id,
        "action": job.action,
        "status": job.status,
        "started_at": job.started_at.isoformat(),
        "completed_at": job.completed_at.isoformat() if job.completed_at else None,
        "error_message": job.error_message,
        "retry_count": job.retry_count,
        "metadata": job.metadata
    }


@router.post("/merchant/{merchant_id}/bulk-sync")
async def bulk_sync_merchant(
    merchant_id: str,
    products: List[Dict[str, Any]],
    policies: List[Dict[str, Any]]
):
    """
    Bulk sync toàn bộ dữ liệu của một merchant
    (Dùng cho initial setup hoặc full re-index)
    
    - **merchant_id**: Merchant ID
    - **products**: List of product data
    - **policies**: List of policy data
    """
    print(f"\n🔄 Bulk sync for merchant {merchant_id}")
    print(f"   Products: {len(products)}")
    print(f"   Policies: {len(policies)}")
    
    try:
        job_ids = await sync_service.bulk_sync_merchant(
            merchant_id=merchant_id,
            products=products,
            policies=policies
        )
        
        return {
            "success": True,
            "message": f"Bulk sync initiated for merchant {merchant_id}",
            "job_ids": job_ids
        }
        
    except Exception as e:
        print(f"❌ Bulk sync error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/merchant/{merchant_id}/data")
async def delete_merchant_data(merchant_id: str):
    """
    Xóa TẤT CẢ dữ liệu của một merchant (CẨNTHẬN!)
    
    - **merchant_id**: Merchant ID
    """
    print(f"\n🗑️  Deleting all data for merchant {merchant_id}")
    
    try:
        success = vector_service.delete_all_merchant_data(merchant_id)
        
        if success:
            # Clear chat history
            if merchant_id in merchant_chat_histories:
                del merchant_chat_histories[merchant_id]
            
            return {
                "success": True,
                "message": f"All data deleted for merchant {merchant_id}"
            }
        else:
            raise Exception("Failed to delete merchant data")
        
    except Exception as e:
        print(f"❌ Delete error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/merchant/{merchant_id}/search")
async def search_merchant_data(
    merchant_id: str,
    query: str,
    source_type: Optional[str] = None,
    limit: int = 10
):
    """
    Search trong dữ liệu của một merchant cụ thể
    
    - **merchant_id**: Merchant ID
    - **query**: Search query
    - **source_type**: (Optional) Filter by PRODUCT or POLICY_PDF
    - **limit**: Số lượng kết quả
    """
    print(f"\n🔍 Search merchant {merchant_id}: {query}")
    
    try:
        results = []
        
        if not source_type or source_type == "PRODUCT":
            # Search products
            product_results = vector_service.similarity_search_by_store(
                query=query,
                store_id=merchant_id,
                k=limit
            )
            for doc in product_results:
                results.append({
                    "content": doc.page_content,
                    "metadata": doc.metadata,
                    "source_type": "PRODUCT"
                })
        
        if not source_type or source_type == "POLICY_PDF":
            # Search policies
            policy_results = vector_service.search_policies_by_store(
                query=query,
                store_id=merchant_id,
                k=limit
            )
            for doc in policy_results:
                results.append({
                    "content": doc.page_content,
                    "metadata": doc.metadata,
                    "source_type": "POLICY_PDF"
                })
        
        return {
            "merchant_id": merchant_id,
            "query": query,
            "count": len(results),
            "results": results
        }
        
    except Exception as e:
        print(f"❌ Search error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
