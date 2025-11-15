from config.settings import PRODUCTS_JSON
from models.rag import ProductRetriever, ProductQA
from utils.data_utils import load_json_data, format_products_for_context

def main():
    """Main function to run the RAG system."""
    try:
        # Load product data
        products = load_json_data(PRODUCTS_JSON)
        
        # Initialize retriever and build index
        retriever = ProductRetriever()
        retriever.build_index(products)
        
        # Initialize QA system
        qa_system = ProductQA()
        
        print("Welcome to the Smart Home Product Assistant!")
        print("You can ask questions about our products, and I'll help you find what you need.")
        print("Type 'quit' to exit.\n")
        
        while True:
            query = input("\nWhat would you like to know about our products? ").strip()
            
            if query.lower() == 'quit':
                print("\nThank you for using our Product Assistant!")
                break
                
            try:
                # Retrieve relevant products
                relevant_products = retriever.search(query)
                
                # Format context
                context = format_products_for_context(relevant_products)
                
                # Generate response with fallback capability
                answer = qa_system.generate_response(query, context, relevant_products)
                print("\n" + answer)
                
            except Exception as e:
                print(f"\nSorry, an error occurred: {str(e)}")
                print("Please try again with a different question.")
    
    except Exception as e:
        print(f"Fatal error: {str(e)}")
        return

if __name__ == "__main__":
    main()