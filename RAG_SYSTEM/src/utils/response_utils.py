from typing import List, Dict, Any

def generate_basic_response(query: str, products: List[Dict[str, Any]]) -> str:
    """Generate a basic response without using OpenAI API."""
    
    # Convert query to lowercase for case-insensitive matching
    query_lower = query.lower()
    
    # Extract key information from query
    response = "Based on your query, "
    
    # Handle different types of queries
    if "price" in query_lower or "cost" in query_lower or "expensive" in query_lower or "cheap" in query_lower:
        # Sort by price
        sorted_products = sorted(products, key=lambda x: x['price'])
        if "expensive" in query_lower:
            sorted_products = sorted_products[::-1]
        
        response += "here are the products sorted by price:\n\n"
        for product in sorted_products[:3]:
            response += f"- {product['productName']}: {product['price']:,} VND\n"
            
    elif "rating" in query_lower or "best" in query_lower or "top" in query_lower:
        # Sort by rating
        sorted_products = sorted(products, key=lambda x: x['rating']['rate'], reverse=True)
        response += "here are the highest-rated products:\n\n"
        for product in sorted_products[:3]:
            response += f"- {product['productName']}: {product['rating']['rate']} stars ({product['rating']['count']} reviews)\n"
            
    elif "discount" in query_lower or "sale" in query_lower:
        # Filter discounted products
        discounted = [p for p in products if 'discount' in p and p['discount']]
        if discounted:
            response += "here are products with discounts:\n\n"
            for product in discounted[:3]:
                response += f"- {product['productName']}: {product['discount']} off, Now: {product['price']:,} VND\n"
        else:
            response += "I couldn't find any products currently on discount."
            
    elif any(brand.lower() in query_lower for brand in ["panasonic", "lumi", "acis", "philips", "siemens", "vimar"]):
        # Filter by brand
        brand_query = next(brand for brand in ["panasonic", "lumi", "acis", "philips", "siemens", "vimar"] 
                         if brand.lower() in query_lower)
        brand_products = [p for p in products if p['brand'].lower() == brand_query.lower()]
        if brand_products:
            response += f"here are products from {brand_query.title()}:\n\n"
            for product in brand_products[:3]:
                response += f"- {product['productName']}: {product['price']:,} VND\n"
        else:
            response += f"I couldn't find any products from {brand_query.title()}."
            
    else:
        # General product information
        response += "here are some relevant products:\n\n"
        for product in products[:3]:
            response += f"- {product['productName']}\n"
            response += f"  Price: {product['price']:,} VND\n"
            response += f"  Brand: {product['brand']}\n"
            response += f"  Rating: {product['rating']['rate']} stars\n"
            if product['quantity'] > 0:
                response += f"  In Stock: {product['quantity']} units\n"
            else:
                response += "  Out of Stock\n"
            response += "\n"
    
    return response