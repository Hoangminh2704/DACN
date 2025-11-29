import os
import random
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import re

from config.settings import settings
from services.product_service import product_service
from agents.sales_agent import sales_agent
from langchain_core.messages import HumanMessage, AIMessage

print("🚀 Đang khởi động Chatbot Backend...")

# Validate settings
settings.validate()

# Initialize FastAPI
app = FastAPI(title="Chatbot RAG API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Chat history (temporary storage)
chat_history = []

# ========================================
# API ENDPOINTS
# ========================================

class Question(BaseModel):
    query: str

class SemanticSearchRequest(BaseModel):
    query: str
    limit: int = 10

@app.get("/")
def read_root():
    return {
        "message": "Chatbot RAG API v2.0 (Refactored)",
        "status": "ready",
        "features": ["semantic_search", "price_filtering", "agent_chat"]
    }

@app.post("/ask")
async def ask_question(question: Question):
    """Endpoint chat với AI agent"""
    global chat_history
    
    print(f"\n💬 Question: {question.query}")
    
    try:
        result = await sales_agent.ainvoke({
            "input": question.query,
            "chat_history": chat_history
        })
        
        answer = result.get('output', 'Không tìm thấy câu trả lời.')
        
        # Update history
        chat_history.append(HumanMessage(content=question.query))
        chat_history.append(AIMessage(content=answer))
        
        if len(chat_history) > 6:
            chat_history = chat_history[-6:]
        
        print(f"🤖 Answer: {answer}")
        
        return {"answer": answer}
    
    except Exception as e:
        print(f"❌ Error: {e}")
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
        
        result = product_service.search_products(query, limit)
        
        print(f"✅ Found {result['total']} products")
        
        return {
            **result,
            "query": query,
            "search_type": "semantic"
        }
    
    except Exception as e:
        print(f"❌ Semantic Search Error: {e}")
        return {"error": str(e), "products": [], "total": 0}

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "vector_store": "loaded",
        "agent": "ready"
    }

print("✅ Chatbot Backend khởi động thành công!")
print(f"📍 API: http://localhost:8000")
print(f"📖 Docs: http://localhost:8000/docs")