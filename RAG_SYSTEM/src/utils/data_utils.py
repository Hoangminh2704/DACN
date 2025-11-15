import json
from typing import List, Dict, Any
from pathlib import Path

def load_json_data(file_path: Path) -> List[Dict[str, Any]]:
    """Load data from a JSON file."""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception as e:
        raise Exception(f"Error loading JSON file {file_path}: {str(e)}")

def format_product_for_context(product: Dict[str, Any]) -> str:
    """Format a product dictionary into a string for context."""
    context = f"{product['productName']}\n"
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
    return context

def format_products_for_context(products: List[Dict[str, Any]]) -> str:
    """Format a list of products into a context string."""
    context = "Available products information:\n\n"
    for i, product in enumerate(products, 1):
        context += f"{i}. {format_product_for_context(product)}\n"
    return context