"""
Test Document API endpoints
"""
import requests
import json

BASE_URL = "http://localhost:8000/api"
STORE_ID = "1"  # Replace with your test store ID

def test_upload_document():
    """Test document upload"""
    url = f"{BASE_URL}/stores/{STORE_ID}/documents/upload"
    
    # Prepare file
    files = {
        'file': ('test-policy.pdf', open('test-policy.pdf', 'rb'), 'application/pdf')
    }
    
    data = {
        'document_type': 'policy'
    }
    
    response = requests.post(url, files=files, data=data)
    print("📤 Upload Response:")
    print(json.dumps(response.json(), indent=2, ensure_ascii=False))
    return response.json()['document']['id']


def test_list_documents():
    """Test list documents"""
    url = f"{BASE_URL}/stores/{STORE_ID}/documents"
    
    response = requests.get(url)
    print("\n📋 List Documents Response:")
    print(json.dumps(response.json(), indent=2, ensure_ascii=False))


def test_get_document(doc_id):
    """Test get document info"""
    url = f"{BASE_URL}/stores/{STORE_ID}/documents/{doc_id}"
    
    response = requests.get(url)
    print(f"\n📄 Get Document {doc_id} Response:")
    print(json.dumps(response.json(), indent=2, ensure_ascii=False))


def test_view_document(doc_id):
    """Test view document (download PDF)"""
    url = f"{BASE_URL}/stores/{STORE_ID}/documents/{doc_id}/view"
    
    response = requests.get(url)
    print(f"\n👁️ View Document {doc_id} Response:")
    print(f"Status: {response.status_code}")
    print(f"Content-Type: {response.headers.get('Content-Type')}")
    print(f"Content-Length: {len(response.content)} bytes")
    
    # Save file
    with open(f"downloaded_{doc_id}.pdf", "wb") as f:
        f.write(response.content)
    print(f"✓ Saved to downloaded_{doc_id}.pdf")


def test_delete_document(doc_id):
    """Test delete document"""
    url = f"{BASE_URL}/stores/{STORE_ID}/documents/{doc_id}"
    
    response = requests.delete(url)
    print(f"\n🗑️ Delete Document {doc_id} Response:")
    print(json.dumps(response.json(), indent=2, ensure_ascii=False))


if __name__ == "__main__":
    print("🧪 Testing Document API\n")
    print("=" * 50)
    
    # Test upload
    doc_id = test_upload_document()
    
    # Wait for processing
    print("\n⏳ Waiting 5 seconds for processing...")
    import time
    time.sleep(5)
    
    # Test list
    test_list_documents()
    
    # Test get
    test_get_document(doc_id)
    
    # Test view
    test_view_document(doc_id)
    
    # Test delete (comment out if you want to keep the document)
    # test_delete_document(doc_id)
    
    print("\n" + "=" * 50)
    print("✓ All tests completed!")
