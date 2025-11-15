from typing import List, Dict, Any
import numpy as np
import faiss
from sentence_transformers import SentenceTransformer
from openai import OpenAI

from config.settings import (
    EMBEDDING_MODEL,
    GPT_MODEL,
    OPENAI_API_KEY,
    TOP_K_RESULTS,
    TEMPERATURE,
    MAX_TOKENS,
    PRODUCT_ASSISTANT_PROMPT
)
from utils.data_utils import format_products_for_context
from utils.response_utils import generate_basic_response

class ProductRetriever:
    def __init__(self, model_name: str = EMBEDDING_MODEL):
        """Initialize the retriever with a sentence transformer model."""
        self.model = SentenceTransformer(model_name)
        self.index = None
        self.products = None
        
    def _prepare_product_texts(self, products: List[Dict[str, Any]]) -> List[str]:
        """Convert products to searchable text format."""
        texts = []
        for product in products:
            text = f"{product['productName']} "
            text += f"{product['productType']} "
            text += f"{product['brand']} "
            text += f"{product['type']} "
            text += f"{' '.join(product['color'])} "
            text += f"{product['state']}"
            texts.append(text)
        return texts
    
    def build_index(self, products: List[Dict[str, Any]]):
        """Build FAISS index from product embeddings."""
        self.products = products
        texts = self._prepare_product_texts(products)
        embeddings = self.model.encode(texts)
        
        dimension = embeddings.shape[1]
        self.index = faiss.IndexFlatL2(dimension)
        self.index.add(embeddings.astype('float32'))
    
    def search(self, query: str, k: int = TOP_K_RESULTS) -> List[Dict[str, Any]]:
        """Search for products based on a query."""
        if self.index is None:
            raise ValueError("Index not built. Call build_index first.")
            
        query_vector = self.model.encode([query])
        distances, indices = self.index.search(query_vector.astype('float32'), k)
        
        return [self.products[idx] for idx in indices[0]]

class ProductQA:
    def __init__(self):
        """Initialize the QA system with OpenAI client."""
        if not OPENAI_API_KEY:
            raise ValueError("OpenAI API key not found. Please check your .env file.")
        
        try:
            self.client = OpenAI(api_key=OPENAI_API_KEY)
            # Test the API key with a minimal request
            self.client.chat.completions.create(
                model=GPT_MODEL,
                messages=[{"role": "user", "content": "test"}],
                max_tokens=5
            )
        except Exception as e:
            raise ValueError(f"Error initializing OpenAI client: {str(e)}\nPlease check your API key and permissions.")
        
    def generate_response(self, query: str, context: str, products: List[Dict[str, Any]]) -> str:
        """Generate a response using GPT model."""
        try:
            response = self.client.chat.completions.create(
                model=GPT_MODEL,
                messages=[
                    {"role": "system", "content": PRODUCT_ASSISTANT_PROMPT},
                    {"role": "user", "content": f"Context:\n{context}\n\nQuestion: {query}"}
                ],
                temperature=TEMPERATURE,
                max_tokens=MAX_TOKENS
            )
            return response.choices[0].message.content
        except Exception as e:
            error_msg = str(e)
            if "insufficient_quota" in error_msg:
                raise ValueError(
                    "OpenAI API quota exceeded. Please:\n"
                    "1. Check your billing settings at https://platform.openai.com/account/billing\n"
                    "2. Set up a payment method if not already done\n"
                    "3. Make sure you have available credits"
                )
            raise ValueError(f"Error calling OpenAI API: {error_msg}")