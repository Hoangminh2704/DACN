"""
Test script cho multi-merchant chatbot system với HYBRID RAG
"""
import requests
import json
import time

BASE_URL = "http://localhost:8000"

def test_sync_product():
    """Test sync product (STATIC data only)"""
    print("\n" + "="*60)
    print("TEST: Sync Product (Static Data)")
    print("="*60)
    
    payload = {
        "merchant_id": "test_merchant_001",
        "source_type": "PRODUCT",
        "action": "add",
        "source_id": "test_product_001",
        "data": {
            "productName": "iPhone 15 Pro Max",
            "category": "Điện thoại",
            # ✅ Static data - index vào vector
            "description": "iPhone 15 Pro Max 256GB - Titan tự nhiên. Màn hình Super Retina XDR 6.7 inch. Chip A17 Pro. Camera 48MP.",
            "attributes": {
                "screen": "6.7 inch Super Retina XDR",
                "chip": "A17 Pro",
                "camera": "48MP",
                "ram": "8GB",
                "storage": "256GB"
            },
            # ❌ Dynamic data - KHÔNG index (sẽ query realtime từ DB)
            # "price": 29990000,
            # "quantity": 50,
            # "stockStatus": "IN_STOCK"
        }
    }
    
    response = requests.post(f"{BASE_URL}/api/v2/sync", json=payload)
    print(f"Status: {response.status_code}")
    result = response.json()
    print(f"Response: {json.dumps(result, indent=2, ensure_ascii=False)}")
    
    if result.get("success"):
        job_id = result.get("job_id")
        print(f"\n✅ Sync job created: {job_id}")
        
        # Wait and check status
        time.sleep(3)
        status_response = requests.get(f"{BASE_URL}/api/v2/sync/status/{job_id}")
        status = status_response.json()
        print(f"Job status: {status.get('status')}")
        
        return True
    return False


def test_chat():
    """Test chat với merchant bot (Hybrid RAG)"""
    print("\n" + "="*60)
    print("TEST: Chat with Merchant Bot (Hybrid RAG)")
    print("="*60)
    
    test_queries = [
        {
            "message": "Có iPhone 15 Pro Max không?",
            "description": "Test tìm sản phẩm (static từ vector)"
        },
        {
            "message": "iPhone 15 Pro Max giá bao nhiêu?",
            "description": "Test lấy giá realtime (dynamic từ DB)"
        },
        {
            "message": "Còn hàng không?",
            "description": "Test stock status (dynamic từ DB)"
        }
    ]
    
    for idx, query in enumerate(test_queries, 1):
        print(f"\n--- Query {idx}: {query['description']} ---")
        
        payload = {
            "merchant_id": "test_merchant_001",
            "message": query["message"]
        }
        
        response = requests.post(f"{BASE_URL}/api/v2/chat", json=payload)
        
        if response.status_code == 200:
            result = response.json()
            print(f"💬 User: {payload['message']}")
            print(f"🤖 Bot: {result.get('answer')}")
            print(f"📚 Sources: {json.dumps(result.get('sources', []), indent=2, ensure_ascii=False)}")
        else:
            print(f"❌ Error: {response.text}")
            return False
        
        time.sleep(2)  # Delay between queries
    
    return True


def test_search():
    """Test search trong merchant data"""
    print("\n" + "="*60)
    print("TEST: Search Merchant Data")
    print("="*60)
    
    params = {
        "query": "iPhone",
        "source_type": "PRODUCT",
        "limit": 5
    }
    
    response = requests.get(
        f"{BASE_URL}/api/v2/merchant/test_merchant_001/search",
        params=params
    )
    print(f"Status: {response.status_code}")
    
    if response.status_code == 200:
        result = response.json()
        print(f"\n🔍 Query: {params['query']}")
        print(f"📊 Found: {result.get('count')} results")
        
        for idx, item in enumerate(result.get('results', []), 1):
            print(f"\n--- Result {idx} ---")
            print(f"Content: {item.get('content')[:100]}...")
            print(f"Metadata: {json.dumps(item.get('metadata', {}), indent=2, ensure_ascii=False)}")
        
        return True
    else:
        print(f"❌ Error: {response.text}")
        return False


def test_delete_product():
    """Test delete product"""
    print("\n" + "="*60)
    print("TEST: Delete Product")
    print("="*60)
    
    payload = {
        "merchant_id": "test_merchant_001",
        "source_type": "PRODUCT",
        "action": "delete",
        "source_id": "test_product_001"
    }
    
    response = requests.post(f"{BASE_URL}/api/v2/sync", json=payload)
    print(f"Status: {response.status_code}")
    result = response.json()
    print(f"Response: {json.dumps(result, indent=2, ensure_ascii=False)}")
    
    return result.get("success", False)


def main():
    """Run all tests"""
    print("🚀 Starting Multi-Merchant Chatbot Tests...")
    print(f"Base URL: {BASE_URL}")
    
    try:
        # Test 1: Sync product
        if test_sync_product():
            print("\n✅ Test 1: PASSED - Sync Product")
        else:
            print("\n❌ Test 1: FAILED - Sync Product")
            return
        
        # Wait for indexing
        print("\n⏳ Waiting for indexing to complete...")
        time.sleep(5)
        
        # Test 2: Search
        if test_search():
            print("\n✅ Test 2: PASSED - Search")
        else:
            print("\n❌ Test 2: FAILED - Search")
        
        # Test 3: Chat
        if test_chat():
            print("\n✅ Test 3: PASSED - Chat")
        else:
            print("\n❌ Test 3: FAILED - Chat")
        
        # Test 4: Delete
        if test_delete_product():
            print("\n✅ Test 4: PASSED - Delete Product")
        else:
            print("\n❌ Test 4: FAILED - Delete Product")
        
        print("\n" + "="*60)
        print("✅ ALL TESTS COMPLETED")
        print("="*60)
        
    except requests.exceptions.ConnectionError:
        print("\n❌ ERROR: Cannot connect to server")
        print(f"   Make sure server is running at {BASE_URL}")
        print(f"   Run: uvicorn api:app --reload --port 8000")
    except Exception as e:
        print(f"\n❌ ERROR: {e}")


if __name__ == "__main__":
    main()
