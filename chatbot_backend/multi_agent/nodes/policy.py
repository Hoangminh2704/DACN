"""
Policy Node — Specialized agent for detailed policy explanations.

Unlike Support Agent (general queries), Policy Agent focuses on:
- Detailed policy explanations with structured answers
- Step-by-step guides for complex procedures
- Policy comparisons and eligibility checks
- FAQ-style policy knowledge base

Uses the same Qdrant store_documents collection with enhanced formatting.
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
    """Lazily initialise Qdrant client + embedding model."""
    global _qdrant_client, _embeddings
    if _qdrant_client is None:
        from config.settings import settings
        _qdrant_client = QdrantClient(url=settings.QDRANT_URL, api_key=settings.QDRANT_API_KEY)
        _embeddings = HuggingFaceEmbeddings(
            model_name=_EMBEDDING_MODEL, model_kwargs={"device": "cpu"}
        )
    return _qdrant_client, _embeddings


def _rag_search_with_context(query: str, store_id: str, top_k: int = 8) -> dict:
    """
    Enhanced RAG search that returns structured context for policy explanations.
    Returns both the search results and metadata for better formatting.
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
            return {
                "found": False,
                "results": [],
                "summary": "Không tìm thấy thông tin chính sách liên quan."
            }

        formatted_results = []
        policy_types = set()

        for hit in results.points:
            payload = hit.payload
            content_type = payload.get("content_type", "")
            text = payload.get("text", "")
            policy_type = payload.get("policy_type", "policy")
            title = payload.get("title", "")

            policy_types.add(policy_type)

            if content_type == "policy_manual":
                formatted_results.append({
                    "type": "policy",
                    "title": title,
                    "policy_type": policy_type,
                    "content": text,
                    "source": f"Chính sách: {title}"
                })
            else:
                fname = payload.get("file_name", "Tài liệu")
                page = payload.get("page", "?")
                formatted_results.append({
                    "type": "document",
                    "title": fname,
                    "policy_type": policy_type,
                    "content": text,
                    "source": f"Tài liệu: {fname} (Trang {page})"
                })

        return {
            "found": True,
            "results": formatted_results,
            "policy_types": list(policy_types),
            "summary": f"Tìm thấy {len(formatted_results)} tài liệu liên quan"
        }

    except Exception as exc:
        return {
            "found": False,
            "results": [],
            "summary": f"Lỗi khi truy vấn tài liệu: {exc}"
        }


# ── Policy LLM (enhanced for structured policy answers) ──────────────────────
_policy_llm = ChatOpenAI(model="gpt-4o", temperature=0.3, max_tokens=1024)

_POLICY_SYSTEM_PROMPT = """Bạn là chuyên gia tư vấn CHÍNH SÁCH của một shop trên nền tảng ShopSphere.

Nhiệm vụ của bạn:
- Trả lời CHI TIẾT và CÓ CẤU TRÚC về các chính sách của shop
- Cung cấp hướng dẫn từng bước (step-by-step) khi cần
- Kiểm tra điều kiện eligibility khi khách hỏi
- So sánh các loại chính sách nếu cần
- Trả lời bằng TIẾNG VIỆT, rõ ràng, chuyên nghiệp

CẤU TRÚC TRẢ LỜI KHUYẾN NGHỊ:

1. **Tóm tắt nhanh** (1-2 câu): Trả lời ngắn gọn câu hỏi chính
2. **Chi tiết chính sách**: Giải thích đầy đủ với các điều kiện áp dụng
3. **Các bước thực hiện** (nếu có): Numbered list các bước
4. **Lưu ý quan trọng**: Những điều khách cần lưu ý
5. **Nguồn thông tin**: Ghi rõ nguồn (tên chính sách, file tài liệu)

QUY TẮC:
- LUÔN dẫn nguồn cụ thể (tên policy, file PDF)
- Nếu thông tin không đủ, nói rõ và gợi ý khách liên hệ shop
- KHÔNG bịa đặt thông tin
- Ưu tiên thông tin từ policy_manual > document
"""


def policy_node(state: AgentState) -> AgentState:
    """
    Policy_Agent node that:
      1. Extracts store_id from state (multi-tenant isolation).
      2. Performs enhanced RAG search in Qdrant.
      3. Synthesizes a structured policy answer via the policy LLM.
      4. Returns answer and appends messages.
    """
    store_id = state["store_id"]
    last_message = state["messages"][-1].content

    # Enhanced RAG search
    rag_data = _rag_search_with_context(last_message, store_id, top_k=8)

    if not rag_data["found"]:
        answer = (
            "Xin lỗi, hiện tại mình không tìm thấy thông tin chính sách liên quan đến "
            "yêu cầu của bạn. Bạn có thể:\n\n"
            "1. Liên hệ trực tiếp với shop để được tư vấn chi tiết\n"
            "2. Thử diễn đạt câu hỏi theo cách khác\n\n"
            "Mình sẵn sàng hỗ trợ bạn ngay khi có thông tin!"
        )
        return {
            "messages": [AIMessage(content=answer)],
            "answer": answer,
            "next_agent": "__end__",
        }

    # Build context for the LLM
    context_parts = []
    for idx, result in enumerate(rag_data["results"], 1):
        context_parts.append(
            f"[{idx}] {result['source']}\n"
            f"Loại: {result['policy_type']}\n"
            f"Nội dung: {result['content'][:800]}"
        )

    rag_context = "\n\n".join(context_parts)

    full_prompt = f"""{_POLICY_SYSTEM_PROMPT}

THÔNG TIN TÌM KIẾM ĐƯỢC:
{rag_context}

Câu hỏi của khách: {last_message}

Hãy trả lời theo cấu trúc khuyến nghị ở system prompt."""

    response = _policy_llm.invoke(full_prompt)
    answer = response.content.strip()

    return {
        "messages": [AIMessage(content=answer)],
        "answer": answer,
        "next_agent": "__end__",
    }
