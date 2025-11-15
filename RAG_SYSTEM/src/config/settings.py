import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Base paths
BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = BASE_DIR / 'Data'
MODELS_DIR = BASE_DIR / 'models'

# Data files
PRODUCTS_JSON = DATA_DIR / 'products.json'

# API Keys
OPENAI_API_KEY = os.getenv('OPENAI_API_KEY')

# Model configurations
EMBEDDING_MODEL = 'all-MiniLM-L6-v2'
GPT_MODEL = 'gpt-3.5-turbo'

# RAG configurations
TOP_K_RESULTS = 3
TEMPERATURE = 0.7
MAX_TOKENS = 500

# System prompts
PRODUCT_ASSISTANT_PROMPT = """You are a helpful smart home product assistant. Answer questions based on the product information provided.
Be concise but informative. Recommend products based on their features, ratings, and availability.
Always mention prices in VND and include key details like brand, status, and ratings.
If asked about something not in the context, say you don't have that information."""