# Smart Home Product RAG System

This is a Retrieval-Augmented Generation (RAG) system for smart home products, combining semantic search with GPT-3.5 for intelligent product recommendations and inquiries.

## Project Structure

```
RAG_SYSTEM/
│
├── src/
│   ├── config/
│   │   └── settings.py      # Configuration and environment settings
│   │
│   ├── models/
│   │   ├── product.py       # Product data models
│   │   └── rag.py          # RAG system implementation
│   │
│   ├── utils/
│   │   └── data_utils.py    # Utility functions for data handling
│   │
│   └── main.py             # Main application entry point
│
├── Data/
│   ├── products.json       # Product database
│   └── productsDataType.ts # Product type definitions
│
├── requirements.txt        # Python dependencies
├── .env                   # Environment variables
└── README.md             # Project documentation
```

## Setup

1. Create a virtual environment:
   ```bash
   python -m venv venv
   ```

2. Activate the virtual environment:
   - Windows:
     ```bash
     .\venv\Scripts\activate
     ```
   - Unix/MacOS:
     ```bash
     source venv/bin/activate
     ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Create a `.env` file in the root directory with your OpenAI API key:
   ```
   OPENAI_API_KEY=your_api_key_here
   ```

## Usage

Run the application:
```bash
python src/main.py
```

You can then interact with the system by asking questions about products, such as:
- "What smart locks do you have?"
- "Show me the best-rated cameras"
- "What products are on discount?"
- "Tell me about Panasonic products"

## Features

- Semantic search using sentence transformers
- Vector similarity search with FAISS
- Natural language understanding with GPT-3.5
- Product information retrieval and formatting
- Interactive command-line interface

## Dependencies

- langchain
- openai
- python-dotenv
- sentence-transformers
- faiss-cpu
- numpy
- pandas