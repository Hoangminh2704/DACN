#!/bin/bash

# Quick test for Layout API
# Make sure backend server is running on port 4000

echo "=== Testing Layout API ==="
echo ""

# Step 1: Get a store ID (you need to replace this with your actual store ID)
STORE_ID="55f1c67b-4c56-44d0-9e2b-ed90954d3553"

echo "📌 Using Store ID: $STORE_ID"
echo ""

# Test 1: GET layout config (should return default config if not set)
echo "🧪 Test 1: GET /api/store/$STORE_ID/layout"
echo "Expected: Default layout configuration"
echo ""
curl -s "http://localhost:4000/api/store/$STORE_ID/layout" | jq '.'
echo ""
echo "---"
echo ""

# Test 2: UPDATE layout config (requires auth token)
# First, you need to login and get a token
# Replace YOUR_EMAIL and YOUR_PASSWORD with your credentials
echo "🔐 Getting auth token..."
TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"minhtest@gmail.com","password":"minhtest"}' | jq -r '.token')

if [ "$TOKEN" != "null" ] && [ ! -z "$TOKEN" ]; then
  echo "✅ Token obtained"
  echo ""
  
  # Test 3: UPDATE layout config
  echo "🧪 Test 2: PUT /api/store/$STORE_ID/layout"
  echo "Expected: Updated configuration"
  echo ""
  curl -s -X PUT "http://localhost:4000/api/store/$STORE_ID/layout" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d '[
      { "id": "hero-banner", "visible": true, "order": 1 },
      { "id": "featured-products", "visible": true, "order": 2 },
      { "id": "new-arrivals", "visible": false, "order": 3 },
      { "id": "blog-section", "visible": true, "order": 4 }
    ]' | jq '.'
  echo ""
  echo "---"
  echo ""
  
  # Test 4: GET again to verify update
  echo "🧪 Test 3: GET /api/store/$STORE_ID/layout (verify update)"
  echo "Expected: Updated configuration"
  echo ""
  curl -s "http://localhost:4000/api/store/$STORE_ID/layout" | jq '.'
  echo ""
else
  echo "❌ Failed to get auth token. Please update YOUR_EMAIL and YOUR_PASSWORD in the script."
  echo ""
  echo "You can still test GET endpoint without auth:"
  echo "curl http://localhost:4000/api/store/$STORE_ID/layout"
fi

echo ""
echo "=== Testing Complete ==="
