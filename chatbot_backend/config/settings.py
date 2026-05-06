import os
from dotenv import load_dotenv
from typing import Optional
from pathlib import Path

# Load .env from chatbot_backend directory
env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

class Settings:
    """Cấu hình tập trung cho ứng dụng chatbot"""
    
    # OpenAI
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    OPENAI_MODEL: str = "gpt-4o-mini"  # 🔥 Hoặc "gpt-4" nếu cần accuracy cao hơn
    OPENAI_TEMPERATURE: float = 0.0
    OPENAI_MAX_TOKENS: int = 300  # Giảm từ 512 xuống 300 để tránh rate limit
    
    # PostgreSQL (for direct sync)
    DATABASE_URL: str = os.getenv("DATABASE_URL", "")
    DIRECT_URL: Optional[str] = os.getenv("DIRECT_URL")
    
    # Supabase
    SUPABASE_URL: Optional[str] = os.getenv("SUPABASE_URL")
    SUPABASE_KEY: Optional[str] = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_ANON_KEY")
    SUPABASE_PRODUCTS_TABLE: str = os.getenv("SUPABASE_PRODUCTS_TABLE", "Product")
    
    # Vector Store
    VECTOR_STORE_DIR: str = "vector_store"
    RETRIEVER_K: int = 2  # Giảm từ 4 xuống 2 để giảm token usage
    POLICY_COLLECTION_NAME: str = "policy_returns"
    
    # Qdrant Vector Database
    QDRANT_URL: str = os.getenv("QDRANT_URL", "http://localhost:9333")
    QDRANT_API_KEY: Optional[str] = os.getenv("QDRANT_API_KEY")
    QDRANT_COLLECTION_NAME: str = "store_documents"
    
    # Embeddings
    EMBEDDING_MODEL: str = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
    
    # Semantic Search
    SEMANTIC_SEARCH_LIMIT: int = 50
    MIN_RELEVANCE_SCORE: int = 20
    
    # Price Parsing
    PRICE_PATTERNS = {
        "under": r'dưới\s+(\d+(?:\.\d+)?)\s*(triệu|tr|trieu)',
        "over": r'trên\s+(\d+(?:\.\d+)?)\s*(triệu|tr|trieu)',
        "range_words": r'từ\s+(\d+(?:\.\d+)?)\s+đến\s+(\d+(?:\.\d+)?)\s*(triệu|tr|trieu)',
        "range_dash": r'(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*(triệu|tr|trieu)',
        "approx": r'khoảng\s+(\d+(?:\.\d+)?)\s*(triệu|tr|trieu)',
        "exact": r'(\d+(?:\.\d+)?)\s*(triệu|tr|trieu)',
    }
    
    @classmethod
    def validate(cls):
        """Kiểm tra các biến môi trường cần thiết"""
        if not cls.OPENAI_API_KEY:
            raise ValueError("OPENAI_API_KEY không được tìm thấy trong .env")
        
        if not cls.SUPABASE_URL or not cls.SUPABASE_KEY:
            print("⚠ Warning: Supabase credentials không đầy đủ")

        if not cls.DIRECT_URL:
            print("⚠ Warning: DIRECT_URL chưa được set, sẽ fallback DATABASE_URL")
        
        return cls

settings = Settings.validate()
