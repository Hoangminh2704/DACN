import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import subprocess

from config.settings import settings
from services.product_service import product_service
from services.store_config_service import get_store_ai_config, clear_config_cache
from agents.sales_agent import sales_agent, create_sales_agent_for_store
from langchain_core.messages import HumanMessage, AIMessage

# Routers
from routes.merchant_routes import router as merchant_router
from routes.documents import router as documents_router
from routes.policy_sync import router as policy_sync_router
# from routes.ai_config import router as ai_config_router
# from routes.legacy import router as legacy_router
# from routes.webhook import router as webhook_router

app = FastAPI(title="Chatbot RAG API", version="3.0.0 (Multi-Store)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(merchant_router)
app.include_router(documents_router, prefix="/api", tags=["documents"])
app.include_router(policy_sync_router, prefix="/api", tags=["policy-sync"])
# app.include_router(ai_config_router)
# app.include_router(legacy_router)
# app.include_router(webhook_router)

# ========================================
# MODELS
# ========================================

class Question(BaseModel):
    query: str
    storeId: Optional[str] = None

class SemanticSearchRequest(BaseModel):
    query: str
    limit: int = 10

class WebhookData(BaseModel):
    action: str
    entityType: str
    storeId: str
    entityId: Optional[str] = None

class ClearCacheRequest(BaseModel):
    storeId: Optional[str] = None

# ========================================
# STATE
# ========================================

chat_histories = {}

# ========================================
# ROUTES
# ========================================

@app.get("/")
def read_root():
    return {
        "v1": "Legacy endpoints (/ask, /search, /webhook)",
        "v2": "Multi-merchant endpoints (/api/v2/chat, /api/v2/sync, ...)"
    }

@app.post("/ask")
async def ask_question(question: Question):
    global chat_histories

    store_id = question.storeId

    try:
        ai_config = await get_store_ai_config(store_id) if store_id else None
        agent = create_sales_agent_for_store(store_id, ai_config) if store_id else sales_agent

        # history
        key = store_id or "default"
        if key not in chat_histories:
            chat_histories[key] = []
        history = chat_histories[key]

        result = await agent.ainvoke({
            "input": question.query,
            "chat_history": history
        })

        answer = result.get('output', 'Không tìm thấy câu trả lời.')

        history.append(HumanMessage(content=question.query))
        history.append(AIMessage(content=answer))

        chat_histories[key] = history[-6:]

        return {"answer": answer, "storeId": store_id}

    except Exception as e:
        import traceback
        traceback.print_exc()
        return {"error": str(e)}

@app.post("/semantic-search")
async def semantic_search(request: SemanticSearchRequest):
    try:
        query = request.query.strip()
        limit = min(request.limit, settings.SEMANTIC_SEARCH_LIMIT)

        if not query:
            return {"products": [], "total": 0, "query": query}

        result = product_service.search_products(query, limit)

        return {
            **result,
            "query": query,
            "search_type": "semantic"
        }

    except Exception as e:
        return {"error": str(e), "products": [], "total": 0}

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "vector_store": "loaded",
        "agent": "ready"
    }

@app.post("/api/ai-config/clear-cache")
async def clear_ai_config_cache(request: ClearCacheRequest):
    clear_config_cache(request.storeId)
    return {
        "success": True,
        "message": f"Cleared AI config cache for {request.storeId or 'all stores'}"
    }

@app.post("/webhook/sync")
async def webhook_sync(data: WebhookData):
    try:
        script = "sync_products.py" if data.entityType == "product" else "sync_policies.py"

        result = subprocess.run(
            ["python", f"scripts/{script}", "--store-id", data.storeId],
            capture_output=True,
            text=True,
            cwd=os.path.dirname(__file__)
        )

        if result.returncode == 0:
            return {"status": "success", "output": result.stdout}
        else:
            return {"status": "error", "message": result.stderr}

    except Exception as e:
        return {"status": "error", "message": str(e)}

# ========================================
# REALTIME SYNC
# ========================================

from services.sync_service import SyncService
from models.schemas import SyncRequest, SyncResponse, SourceType

sync_service = SyncService()

@app.post("/api/v2/sync", response_model=SyncResponse)
async def sync_product_realtime(request: SyncRequest):
    try:
        if request.source_type != SourceType.PRODUCT:
            return SyncResponse(success=False, message="Unsupported source type")

        job_id = await sync_service.sync_product(
            merchant_id=request.merchant_id,
            product_id=request.source_id,
            action=request.action,
            product_data=request.data
        )

        return SyncResponse(
            success=True,
            message="Sync initiated",
            job_id=job_id
        )

    except Exception as e:
        return SyncResponse(success=False, message=str(e))

