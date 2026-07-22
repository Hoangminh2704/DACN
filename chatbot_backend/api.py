import os
import random
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Dict, List
import re
import httpx

from config.settings import settings
from services.product_service import product_service
from services.store_config_service import get_store_ai_config, clear_config_cache
from agents.sales_agent import sales_agent, create_sales_agent_for_store
from langchain_core.messages import HumanMessage, AIMessage
import asyncio
import subprocess

# Multi-agent LangGraph
from multi_agent import shop_graph as _multi_agent_graph

# Import new multi-merchant routes
from routes.merchant_routes import router as merchant_router
from routes.documents import router as documents_router
from routes.policy_sync import router as policy_sync_router

print("🚀 Đang khởi động Chatbot Backend...")

# Validate settings
settings.validate()

# Initialize FastAPI
app = FastAPI(title="Chatbot RAG API", version="3.0.0 (Multi-Store)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include multi-merchant routes
app.include_router(merchant_router)
app.include_router(documents_router, prefix="/api", tags=["documents"])
app.include_router(policy_sync_router, prefix="/api", tags=["policy-sync"])

# Chat history per store (dict of store_id -> history)
chat_histories = {}


async def get_store_display_name(store_id: str) -> Optional[str]:
    """Fetch a human-friendly store name from the main backend."""
    backend_url = os.getenv("BACKEND_API_URL", "http://localhost:4000")
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{backend_url}/api/store/settings/{store_id}", timeout=5.0)
            if response.status_code != 200:
                return None
            payload = response.json() or {}
            data = payload.get("data") or payload
            if isinstance(data, dict):
                return data.get("name") or data.get("storeName") or data.get("shopName")
    except Exception as exc:
        print(f"⚠️ Could not fetch store display name for {store_id}: {exc}")
    return None

# ========================================
# API ENDPOINTS (Legacy - v1)
# ========================================

class Question(BaseModel):
    query: str
    storeId: Optional[str] = None  # ◄─── MỚI: Store ID (optional for backward compat)

class SemanticSearchRequest(BaseModel):
    query:   str
    limit:   int = 10
    storeId: Optional[str] = None   # ◄─── thêm: filter theo store

class ImageSearchRequest(BaseModel):
    """Request model for image search endpoint"""
    image: str  # Base64 encoded image (with or without data URL prefix)
    query: Optional[str] = None  # Optional text query to refine search
    storeId: Optional[str] = None  # Store/Merchant ID for filtering products
    limit: int = 10  # Maximum number of results

class ImageSearchRequest(BaseModel):
    """Request model for image search endpoint"""
    image: str  # Base64 encoded image (with or without data URL prefix)
    query: Optional[str] = None  # Optional text query to refine search
    storeId: Optional[str] = None  # Store/Merchant ID for filtering products
    limit: int = 10  # Maximum number of results

class WebhookData(BaseModel):
    """Webhook payload từ backend"""
    action: str  # "create", "update", "delete"
    entityType: str  # "product", "policy"
    storeId: str
    entityId: Optional[str] = None

@app.get("/")
def read_root():
    return {
        "message": "Chatbot RAG API v3.0 (Multi-Store Support)",
        "status": "ready",
        "features": ["semantic_search", "price_filtering", "agent_chat", "multi_store", "auto_sync"],
        "api_versions": {
            "v1": "Legacy endpoints (/ask, /search, /webhook)",
            "v2": "Multi-merchant endpoints (/api/v2/chat, /api/v2/sync, ...)"
        }
    }

@app.post("/ask")
async def ask_question(question: Question):
    """
    Endpoint chat với AI agent
    
    Body:
        query: Câu hỏi
        storeId: (Optional) ID của shop. Nếu có, chatbot chỉ trả lời về shop đó.
    """
    global chat_histories
    
    store_id = question.storeId
    print(f"\n💬 Question: {question.query}")
    if store_id:
        print(f"🏪 Store: {store_id}")
    
    try:
        # Lấy AI config từ store (nếu có storeId)
        ai_config = None
        store_name = None
        if store_id:
            ai_config = await get_store_ai_config(store_id)
            store_name = await get_store_display_name(store_id)
        
        # Tạo agent cho shop cụ thể với AI config
        agent = create_sales_agent_for_store(store_id, ai_config) if store_id else sales_agent
        
        # Lấy chat history của shop này
        if store_id:
            if store_id not in chat_histories:
                chat_histories[store_id] = []
            history = chat_histories[store_id]
        else:
            if "default" not in chat_histories:
                chat_histories["default"] = []
            history = chat_histories["default"]
        
        result = await agent.ainvoke({
            "input": question.query,
            "chat_history": history
        })
        
        answer = result.get('output', 'Không tìm thấy câu trả lời.')
        
        # Update history
        history.append(HumanMessage(content=question.query))
        history.append(AIMessage(content=answer))
        
        # Giữ tối đa 6 messages (3 turns)
        if len(history) > 6:
            if store_id:
                chat_histories[store_id] = history[-6:]
            else:
                chat_histories["default"] = history[-6:]
        
        print(f"🤖 Answer: {answer[:100]}...")
        
        return {"answer": answer, "storeId": store_id}
    
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
        return {"error": str(e)}


# ========================================
# MULTI-AGENT ENDPOINT (LangGraph)
# ========================================

class MultiAgentRequest(BaseModel):
    """Request model for the multi-agent LangGraph endpoint."""
    query:     str
    storeId:   str                      # REQUIRED — enforces tenant isolation
    sessionId: Optional[str] = None     # Optional — enables conversation memory across turns


@app.post("/ask-multi-agent")
async def ask_multi_agent(req: MultiAgentRequest):
    """
    Multi-Agent chat endpoint using LangGraph.

    Flow:
      1. router_node  → classifies intent (support / sales / general)
      2a. Support_Agent → Qdrant RAG (store_documents, filtered by store_id)
      2b. Sales_Agent   → tool-calling loop (hybrid search, price/stock)
      3. Returns final answer.

    Body:
        query:   Câu hỏi của khách
        storeId: ID của shop (bắt buộc — đảm bảo data isolation)
    """
    store_id   = req.storeId
    query      = req.query.strip()
    session_id = req.sessionId  # defaults to None if not provided by frontend

    print(f"\n💬 [Multi-Agent] Store: {store_id} | Query: {query}")

    if not store_id:
        return {"error": "storeId is required for multi-agent endpoint"}

    try:
        # Load per-store AI config
        ai_config = await get_store_ai_config(store_id)
        store_name = await get_store_display_name(store_id)

        # Initialise state
        initial_state = {
            "messages":   [HumanMessage(content=query)],
            "store_id":   store_id,
            "store_name": store_name,
            "next_agent": None,
            "intent":     None,
            "answer":     None,
        }

        # Build config: use session_id as thread_id for memory persistence
        config = {"configurable": {"thread_id": session_id}} if session_id else {}

        # Invoke the compiled LangGraph (checkpointer auto-saves/loads conversation history)
        result = await asyncio.to_thread(
            _multi_agent_graph.invoke,
            initial_state,
            config,
        )

        answer = result.get("answer", "Không tìm thấy câu trả lời.")
        intent = result.get("intent", "unknown")
        products = result.get("products")

        safe_products = []
        for product in products or []:
            if isinstance(product, dict):
                trimmed = dict(product)
                image_url = trimmed.get("imageUrl")
                if isinstance(image_url, str) and len(image_url) > 120:
                    trimmed["imageUrl"] = image_url[:120] + "..."
                safe_products.append(trimmed)

        print(f"🤖 [Multi-Agent] Intent: {intent} | Answer: {answer[:80]}...")
        if safe_products:
            print(f"🧾 [Multi-Agent] Products sample: {safe_products[:2]}")

        return {
            "answer":   answer,
            "storeId":  store_id,
            "intent":   intent,
            "products": products,
        }

    except Exception as e:
        print(f"❌ Multi-Agent Error: {e}")
        import traceback
        traceback.print_exc()
        return {"error": str(e)}


@app.post("/semantic-search")
async def semantic_search(request: SemanticSearchRequest):
    """Endpoint semantic search với price filtering"""
    try:
        query = request.query.strip()
        limit = min(request.limit, settings.SEMANTIC_SEARCH_LIMIT)
        
        if not query:
            return {"products": [], "total": 0, "query": query}
        
        print(f"\n🔍 Semantic Search: '{query}' (limit: {limit})")

        result = product_service.search_products(query, store_id=request.storeId, limit=limit)
        
        print(f"✅ Found {result['total']} products")
        
        return {
            **result,
            "query": query,
            "search_type": "semantic"
        }
    
    except Exception as e:
        print(f"❌ Semantic Search Error: {e}")
        return {"error": str(e), "products": [], "total": 0}

# ========================================
# IMAGE SEARCH ENDPOINT
# ========================================
from services.vision_service import search_products_by_image

@app.post("/image-search")
async def image_search(request: ImageSearchRequest):
    """
    🔍 Image Search Endpoint - Tìm kiếm sản phẩm bằng hình ảnh

    Sử dụng GPT-4o Vision để phân tích ảnh và tìm sản phẩm tương tự trong database.

    Body:
        image: Ảnh dạng base64 (có thể có hoặc không có prefix data:image/...)
        query: (Optional) Câu hỏi text để refine kết quả tìm kiếm
        storeId: (Optional) ID của shop để filter sản phẩm
        limit: (Optional) Số lượng kết quả tối đa (mặc định: 10)

    Returns:
        {
            "success": True/False,
            "results": [...],
            "analysis": {...},
            "total": int,
            "warning": "..." (nếu có)
        }
    """
    print(f"\n🖼️ Image Search Request:")
    print(f"   Store: {request.storeId or 'all'}")
    print(f"   Query: {request.query or 'none'}")
    print(f"   Image size: {len(request.image)} bytes")

    try:
        # Validate image data
        if not request.image or len(request.image) < 100:
            return {
                "success": False,
                "results": [],
                "error": "Image data is too short or empty"
            }

        # Call vision service
        result = search_products_by_image(
            image_base64=request.image,
            query=request.query,
            merchant_id=request.storeId,
            limit=request.limit
        )

        return result

    except Exception as e:
        print(f"❌ Image Search Error: {e}")
        import traceback
        traceback.print_exc()
        return {
            "success": False,
            "results": [],
            "error": str(e),
            "total": 0
        }

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "vector_store": "loaded",
        "agent": "ready"
    }

# ========================================
# AI CONFIG ENDPOINTS
# ========================================

class ClearCacheRequest(BaseModel):
    storeId: Optional[str] = None

@app.post("/api/ai-config/clear-cache")
async def clear_ai_config_cache(request: ClearCacheRequest):
    """
    Clear AI config cache khi admin cập nhật cấu hình
    
    Body:
        storeId: (Optional) Clear cache cho 1 store cụ thể. Nếu không có, clear tất cả.
    """
    clear_config_cache(request.storeId)
    return {
        "success": True,
        "message": f"Cleared AI config cache for {request.storeId or 'all stores'}"
    }

# ========================================
# WEBHOOK ENDPOINTS - AUTO SYNC
# ========================================

@app.post("/webhook/sync")
async def webhook_sync(data: WebhookData):
    """
    Webhook nhận trigger từ backend để auto-sync data
    
    Khi backend có thay đổi (thêm/sửa/xóa product hoặc policy),
    gọi endpoint này để chatbot tự động sync lại.
    """
    print(f"\n🔔 Webhook received: {data.action} {data.entityType} for store {data.storeId}")
    
    try:
        if data.entityType == "product":
            # Sync lại products của shop này
            print(f"🔄 Syncing products for store: {data.storeId}")
            result = subprocess.run(
                ["python", "scripts/sync_products.py", "--store-id", data.storeId],
                capture_output=True,
                text=True,
                cwd=os.path.dirname(__file__)
            )
            
            if result.returncode == 0:
                print(f"✅ Product sync completed: {result.stdout}")
                return {
                    "status": "success",
                    "message": f"Synced products for store {data.storeId}",
                    "output": result.stdout
                }
            else:
                print(f"❌ Product sync failed: {result.stderr}")
                return {
                    "status": "error",
                    "message": f"Failed to sync products: {result.stderr}"
                }
        
        elif data.entityType == "policy":
            # Sync lại policies của shop này
            print(f"🔄 Syncing policies for store: {data.storeId}")
            result = subprocess.run(
                ["python", "scripts/sync_policies.py", "--store-id", data.storeId],
                capture_output=True,
                text=True,
                cwd=os.path.dirname(__file__)
            )
            
            if result.returncode == 0:
                print(f"✅ Policy sync completed: {result.stdout}")
                return {
                    "status": "success",
                    "message": f"Synced policies for store {data.storeId}",
                    "output": result.stdout
                }
            else:
                print(f"❌ Policy sync failed: {result.stderr}")
                return {
                    "status": "error",
                    "message": f"Failed to sync policies: {result.stderr}"
                }
        
        else:
            return {
                "status": "error",
                "message": f"Unknown entity type: {data.entityType}"
            }
    
    except Exception as e:
        print(f"❌ Webhook error: {e}")
        return {
            "status": "error",
            "message": str(e)
        }


# ========================================
# Real-time Product Sync Endpoint (v2)
# ========================================
from services.sync_service import SyncService
from services.recommendation_service import recommendation_service
from models.schemas import SyncRequest, SyncResponse, SourceType

sync_service = SyncService()


@app.post("/api/v2/sync", response_model=SyncResponse)
async def sync_product_realtime(request: SyncRequest):
    """
    🔥 Real-time Product Sync Endpoint
    
    Called by Node.js backend when product is created/updated/deleted.
    Immediately syncs to ChromaDB vector store for chatbot.
    
    Example payload:
    {
      "merchant_id": "55f1c67b-4c56-44d0-9e2b-ed90954d3553",
      "source_type": "PRODUCT",
      "source_id": "123",
      "action": "add",
      "data": {
        "productId": 123,
        "productName": "Gấu Bông Mini",
        "price": 20000,
        ...
      }
    }
    """
    print(f"\n🔔 Real-time sync: {request.action} {request.source_type} {request.source_id} for merchant {request.merchant_id}")
    
    try:
        if request.source_type != SourceType.PRODUCT:
            return SyncResponse(
                success=False,
                message=f"Unsupported source type: {request.source_type}"
            )
        
        # Call sync service
        job_id = await sync_service.sync_product(
            merchant_id=request.merchant_id,
            product_id=request.source_id,
            action=request.action,
            product_data=request.data
        )
        
        print(f"✅ Sync job created: {job_id}")
        
        return SyncResponse(
            success=True,
            message=f"Product {request.action} sync initiated",
            job_id=job_id
        )
        
    except Exception as e:
        print(f"❌ Sync error: {e}")
        import traceback
        traceback.print_exc()
        return SyncResponse(
            success=False,
            message=str(e)
        )


class RecommendationRequest(BaseModel):
    """Request model for the personalized recommendation endpoint.

    Simple: frontend only sends userId + storeId.
    The chatbot backend fetches user profile from Node backend and decides
    whether to use LoRA-based recommendation or fall back to newest products.
    """
    userId: Optional[str] = None
    storeId: Optional[str] = None
    limit: int = 6
    occupation: Optional[str] = None
    interests: Optional[str | List[str]] = None
    recentKeywords: Optional[List[str]] = None


@app.post("/recommend")
async def recommend_products(req: RecommendationRequest):
    """
    Personalized product recommendation endpoint.

    Flow:
      1. Fetch user profile + order count from Node backend
         → GET /api/auth/profile/:userId
      2. If user has NO profile set AND NO orders → return newest products
      3. If user has profile OR orders → call LoRA to get keywords
      4. If LoRA returns keywords → RAG search Qdrant
      5. If Qdrant finds no products → fallback to newest products from Node backend

    Frontend only sends userId + storeId. No occupation/interests in the request.
    """
    BACKEND_URL = os.getenv("BACKEND_API_URL", "http://localhost:4000")

    if not req.storeId:
        return {"error": "storeId is required"}

    user_id = req.userId or ""

    print(f"[POST /recommend] user={user_id} store={req.storeId} limit={req.limit}")

    # ── Step 1: Decide whether to use payload profile or fetch from Node ─────
    user_profile = None
    interests_value = req.interests
    if isinstance(interests_value, list):
        interests_text = ", ".join([str(item) for item in interests_value if item])
    else:
        interests_text = interests_value or ""

    has_payload_profile = bool(
        (req.occupation and req.occupation.strip())
        or (interests_text and interests_text.strip())
        or (req.recentKeywords and len(req.recentKeywords) > 0)
    )

    if has_payload_profile:
        user_profile = {
            "occupation": req.occupation or "",
            "interests": interests_text,
            "recentProductNames": req.recentKeywords or [],
            "orderCount": 0,
        }
        print(
            "[POST /recommend] Using profile from payload: "
            f"occupation={user_profile.get('occupation')}, interests={str(user_profile.get('interests'))[:80]}"
        )
    else:
        profile_url = f"{BACKEND_URL}/api/auth/profile/{user_id}"
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.get(profile_url)
            print(f"[POST /recommend] Profile response status={resp.status_code} url={profile_url}")
            if resp.status_code == 200:
                user_profile = resp.json()
                print(f"[POST /recommend] Node profile: orderCount={user_profile.get('orderCount', 0)}, "
                      f"occupation={user_profile.get('occupation')}, "
                      f"interests={user_profile.get('interests', [])[:3]}")
            else:
                print(f"[POST /recommend] ⚠️ Profile API returned {resp.status_code}: {resp.text[:200]}")
        except Exception as exc:
            print(f"[POST /recommend] ⚠️ Could not fetch user profile from Node ({profile_url}): {exc}")

    # ── Step 2: Decide recommendation strategy ───────────────────────────────
    occupation = user_profile.get("occupation") if user_profile else None
    interests  = user_profile.get("interests")  if user_profile else None
    order_count = user_profile.get("orderCount", 0) if user_profile else 0

    has_profile  = bool(occupation or (isinstance(interests, list) and len(interests) > 0))
    has_orders   = order_count > 0

    if not has_profile and not has_orders:
        # ── NO profile + NO orders → return newest products immediately ─────────
        print("[POST /recommend] No profile & no orders → returning newest products")
        result = {
            "keywords": [],
            "products": [],
            "total": 0,
            "source": "no_profile",
            "isPersonalized": False,
        }
    else:
        # ── Has profile OR orders → run full recommendation pipeline ───────────
        # Build interests string from array
        interests_str = ""
        if isinstance(interests, list) and interests:
            interests_str = ", ".join([str(item) for item in interests if item])
        elif isinstance(interests, str):
            interests_str = interests

        result = await recommendation_service.recommend(
            userId=user_id,
            occupation=occupation or "",
            interests=interests_str,
            recentKeywords=user_profile.get("recentProductNames", []) if user_profile else [],
            storeId=req.storeId,
            excludeIds=None,
            limit=max(req.limit, 20),
        )

        # ── Step 3: If RAG returned 0 products → fallback to newest ─────────
        if result.get("total", 0) == 0 or not result.get("products"):
            print("[POST /recommend] RAG returned 0 products → falling back to newest products")
            result = {
                "keywords": result.get("keywords", []),
                "products": [],
                "total": 0,
                "source": "rag_empty",
                "isPersonalized": False,
            }

    # ── Fetch newest products if result is still empty ───────────────────────
    if result.get("total", 0) == 0 or not result.get("products"):
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.get(
                    f"{BACKEND_URL}/api/products",
                    params={"storeId": req.storeId, "sort": "newest", "limit": req.limit},
                    headers={"Content-Type": "application/json"},
                )
            if resp.status_code == 200:
                body = resp.json()
                fallback_products = body if isinstance(body, list) else (body.get("products") or [])
                result["products"] = fallback_products[:req.limit]
                result["total"] = len(fallback_products)
                if result["source"] in ("no_profile", "rag_empty"):
                    result["source"] = "newest_fallback"
                print(f"[POST /recommend] Fallback returned {len(fallback_products)} newest products")
        except Exception as exc:
            print(f"[POST /recommend] ⚠️ Fallback fetch failed: {exc}")

    print(f"[POST /recommend] → {result.get('total', 0)} products (source: {result.get('source', 'unknown')})")
    return result


print("✅ Chatbot Backend khởi động thành công!")
print(f"📍 API: http://localhost:8000")
print(f"📖 Docs: http://localhost:8000/docs")