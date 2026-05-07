"""
Test chat API endpoint
"""
import requests
import json

merchant_id = "99c84bd8-2717-4334-b1b0-2b6f48b62872"
api_url = "http://localhost:8000/api/v2/chat"

print(f"\n{'='*60}")
print(f"🧪 Testing Chat API for Thanh Le Shop")
print(f"{'='*60}\n")

test_questions = [
    "tên shop này là gì?",
    "có quần áo không?",
    "có áo thun không?",
    "có điện thoại không?",
    "có những sản phẩm gì?"
]

for question in test_questions:
    print(f"\n❓ Question: {question}")
    print("-" * 60)
    
    payload = {
        "merchant_id": merchant_id,
        "message": question
    }
    
    try:
        response = requests.post(api_url, json=payload, timeout=30)
        
        if response.status_code == 200:
            data = response.json()
            answer = data.get("answer", "No answer")
            print(f"✅ Response: {answer}")
        else:
            print(f"❌ Error {response.status_code}: {response.text}")
            
    except requests.exceptions.ConnectionError:
        print("❌ Cannot connect to API. Is the server running?")
        print("   Run: uvicorn api:app --reload --port 8000")
        break
    except Exception as e:
        print(f"❌ Error: {e}")

print(f"\n{'='*60}\n")
