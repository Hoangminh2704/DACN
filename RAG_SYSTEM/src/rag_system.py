import os
import json
from typing import List, Dict, Any
import numpy as np
from sentence_transformers import SentenceTransformer
import faiss
from dotenv import load_dotenv
from openai import OpenAI

# Load environment variables
load_dotenv()

# Initialize OpenAI client
client = OpenAI(api_key=os.getenv('OPENAI_API_KEY'))

class ProductRAG:
    def __init__(self, data_path: str):
        """Initialize the RAG system with product data."""
        self.model = SentenceTransformer('all-MiniLM-L6-v2')
        self.products = self._load_data(data_path)
        self.product_texts = self._prepare_product_texts()
        self.index = self._build_index()
        
    def _load_data(self, data_path: str) -> List[Dict[str, Any]]:
        """Load product data from JSON file."""
        with open(data_path, 'r', encoding='utf-8') as f:
            return json.load(f)
    
    def _prepare_product_texts(self) -> List[str]:
        """Convert products to searchable text format."""
        texts = []
        for product in self.products:
            text = f"Product: {product['productName']}\n"
            text += f"Type: {product['productType']}\n"
            text += f"Brand: {product['brand']}\n"
            text += f"Price: {product['price']:,} VND\n"
            text += f"State: {product['state']}\n"
            text += f"Rating: {product['rating']['rate']} ({product['rating']['count']} reviews)\n"
            text += f"Available Colors: {', '.join(product['color'])}\n"
            text += f"Available Sizes: {', '.join(product['size'])}\n"
            text += f"Quantity in Stock: {product['quantity']}\n"
            if 'discount' in product:
                text += f"Discount: {product['discount']}\n"
            texts.append(text)
        return texts
    
    def _build_index(self) -> faiss.IndexFlatL2:
        """Build FAISS index from product embeddings."""
        embeddings = self.model.encode(self.product_texts)
        dimension = embeddings.shape[1]
        
        index = faiss.IndexFlatL2(dimension)
        index.add(embeddings.astype('float32'))
        return index
    
    def search(self, query: str, k: int = 3) -> List[Dict[str, Any]]:
        """Search for products based on a query."""
        # Encode the query
        query_vector = self.model.encode([query])
        
        # Search the index
        distances, indices = self.index.search(query_vector.astype('float32'), k)
        
        # Return the top k products
        results = []
        for idx in indices[0]:
            product = self.products[idx]
            results.append(product)
            
        return results
    
    def answer_question(self, query: str) -> str:
        """Answer questions about products using GPT-3.5."""
        # Find relevant products
        relevant_products = self.search(query)
        
        if not relevant_products:
            return "I couldn't find any relevant products."
        
        # Prepare context for GPT
        context = "Available products information:\n\n"
        for i, product in enumerate(relevant_products, 1):
            context += f"{i}. {product['productName']}\n"
            context += f"   - Brand: {product['brand']}\n"
            context += f"   - Price: {product['price']:,} VND\n"
            context += f"   - Type: {product['productType']}\n"
            context += f"   - Status: {product['state']}\n"
            if product['quantity'] > 0:
                context += f"   - In Stock: {product['quantity']} units\n"
            else:
                context += "   - Out of Stock\n"
            if 'discount' in product:
                context += f"   - Discount: {product['discount']}\n"
            context += f"   - Rating: {product['rating']['rate']} stars ({product['rating']['count']} reviews)\n"
            context += "\n"
        
        # Prepare the prompt for GPT
        system_prompt = """You are a helpful smart home product assistant. Answer questions based on the product information provided.
        Be concise but informative. Recommend products based on their features, ratings, and availability.
        Always mention prices in VND and include key details like brand, status, and ratings.
        If asked about something not in the context, say you don't have that information."""

        # Call GPT-3.5
        try:
            response = client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": f"Context:\n{context}\n\nQuestion: {query}"}
                ],
                temperature=0.7,
                max_tokens=500
            )
            return response.choices[0].message.content
        except Exception as e:
            return f"Sorry, there was an error generating the response: {str(e)}"

def main():
    # Initialize the RAG system
    rag = ProductRAG('Data/products.json')
    
    print("Welcome to the Smart Home Product Assistant!")
    print("You can ask questions about our products, and I'll help you find what you need.")
    print("Type 'quit' to exit.\n")
    
    while True:
        query = input("\nWhat would you like to know about our products? ").strip()
        
        if query.lower() == 'quit':
            print("\nThank you for using our Product Assistant!")
            break
            
        try:
            answer = rag.answer_question(query)
            print("\n" + answer)
        except Exception as e:
            print(f"\nSorry, an error occurred: {str(e)}")
            print("Please try again with a different question.")

if __name__ == "__main__":
    main()