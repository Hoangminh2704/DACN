"""
Support Node — RAG agent that answers shop-policy questions using Qdrant.

Searches the `store_documents` collection filtered by `store_id` to
enforce strict data isolation between merchants.
"""
from langchain_core.messages import HumanMessage, AIMessage
from langchain_openai import ChatOpenAI

from multi_agent.state import AgentState

# ── Qdrant client ─────────────────────────────────────────────────────────────
from qdrant_client import QdrantClient
from qdrant_client.models import Filter, FieldCondition, MatchValue
from langchain_community.embeddings import HuggingFaceEmbeddings

_EMBEDDING_MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
_QDRANT_COLLECTION = "store_documents"

_qdrant_client: QdrantClient | None = None
_embeddings = None


def _get_clients():
    """Lazily initialise Qdrant client + embedding model (avoids import-time crash)."""
    global _qdrant_client, _embeddings
    if _qdrant_client is None:
        from config.settings import settings
        _qdrant_client = QdrantClient(url=settings.QDRANT_URL, api_key=settings.QDRANT_API_KEY)
        _embeddings = HuggingFaceEmbeddings(
            model_name=_EMBEDDING_MODEL, model_kwargs={"device": "cpu"}
        )
    return _qdrant_client, _embeddings


def _rag_search(query: str, store_id: str, top_k: int = 5) -> str:
    """
    Perform semantic search in Qdrant, scoped to a single `store_id`.

    Payload filter guarantees NO cross-tenant data leakage.
    """
    client, embeddings = _get_clients()

    try:
        query_vector = embeddings.embed_query(query)

        results = client.query_points(
            collection_name=_QDRANT_COLLECTION,
            query=query_vector,
            query_filter=Filter(
                must=[
                    FieldCondition(
                        key="store_id",
                        match=MatchValue(value=store_id),
                    )
                ]
            ),
            limit=top_k,
            with_payload=True,
        )

        if not results or not results.points:
            return "Shop hiện chưa có thông tin chính sách liên quan. Vui lòng liên hệ trực tiếp với shop để biết thêm chi tiết."

        formatted: list[str] = []
        for hit in results.points:
            payload = hit.payload
            content_type = payload.get("content_type", "")
            text = payload.get("text", "")

            if content_type == "policy_manual":
                title = payload.get("title", "Unknown")
                ptype  = payload.get("policy_type", "policy")
                formatted.append(
                    f"📋 [{title}] — Loại: {ptype}\n"
                    f"Nội dung: {text[:600]}{'...' if len(text) > 600 else ''}"
                )
            else:
                fname = payload.get("file_name", "Tài liệu")
                page  = payload.get("page", "?")
                formatted.append(
                    f"📄 [{fname}] (Trang {page})\n"
                    f"Nội dung: {text[:600]}{'...' if len(text) > 600 else ''}"
                )

        return "\n\n".join(formatted)

    except Exception as exc:
        return f"Lỗi khi truy vấn tài liệu: {exc}"


# ── Support LLM (no tools — uses direct RAG) ──────────────────────────────────
_support_llm = ChatOpenAI(model="gpt-4o-mini", temperature=0.3, max_tokens=512)

_SUPPORT_SYSTEM_PROMPT = """Bạn là trợ lý hỗ trợ khách hàng của một shop trên nền tảng ShopSphere.

Nhiệm vụ của bạn:
- Trả lời câu hỏi về CHÍNH SÁCH của shop (đổi trả, bảo hành, vận chuyển, thanh toán, bảo mật).
- Sử dụng KQUẢ TÌM KIẾM được cung cấp bên dưới làm ngữ cảnh.
- Trả lời bằng TIẾNG VIỆT, thân thiện, rõ ràng.
- NÊU NGUỒN nếu có (tên chính sách, tên file PDF).
- Nếu không tìm thấy thông tin, hãy nói rõ và gợi ý khách liên hệ shop.

QUY TẮC:
- KHÔNG bịa đặt thông tin.
- Chỉ trả lời trong phạm vi chính sách shop.
- Nếu câu hỏi ngoài phạm vi, lịch sự từ chối.
"""


def support_node(state: AgentState) -> AgentState:
    """
    Support_Agent node that:
      1. Extracts `store_id` from state (multi-tenant isolation).
      2. Retrieves relevant policy/document chunks from Qdrant.
      3. Synthesises an answer via the support LLM.
      4. Returns `answer` (terminal) and appends messages.
    """
    store_id     = state["store_id"]
    store_name   = state.get("store_name") or "shop này"
    last_message = state["messages"][-1].content

    rag_context  = _rag_search(last_message, store_id, top_k=5)

    support_prompt = _SUPPORT_SYSTEM_PROMPT.replace("ShopSphere", store_name)

    full_prompt = (
        f"{support_prompt}\n\n"
        f"KẾT QUẢ TÌM KIẾM TÀI LIỆU:\n{rag_context}\n\n"
        f"Câu hỏi của khách: {last_message}"
    )

    response  = _support_llm.invoke(full_prompt)
    answer    = response.content.strip()
    next_step = "__end__"

    return {
        "messages":    [AIMessage(content=answer)],
        "answer":      answer,
        "next_agent":  next_step,
    }
