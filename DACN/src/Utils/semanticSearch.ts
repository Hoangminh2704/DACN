const CHATBOT_API_URL = "http://localhost:8000";
const BACKEND_API_URL = "/api"; // Sử dụng proxy của Vite
export interface SemanticSearchResult {
  id: number;
  name: string;
  brand: string;
  category: string;
  relevance_score: number;
  snippet: string;
}

export interface SemanticSearchResponse {
  products: SemanticSearchResult[];
  total: number;
  query: string;
  search_type: string;
}

/**
 * Keyword search qua backend API (traditional)
 */
async function keywordSearch(
  query: string,
  limit: number = 50
): Promise<{ products: any[]; total: number }> {
  try {
    const params = new URLSearchParams({
      search: query,
      limit: limit.toString(),
    });

    const response = await fetch(
      `${BACKEND_API_URL}/products?${params.toString()}`
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    const products = Array.isArray(data) ? data : data.products || [];
    const total = data.total || products.length;

    return { products, total };
  } catch (error) {
    console.error("Keyword search error:", error);
    return { products: [], total: 0 };
  }
}

/**
 * AI Semantic search qua chatbot backend
 */
async function semanticSearch(
  query: string,
  limit: number = 50
): Promise<SemanticSearchResponse> {
  try {
    const response = await fetch(`${CHATBOT_API_URL}/semantic-search`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: query.trim(),
        limit,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data: SemanticSearchResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Semantic search error:", error);
    return {
      products: [],
      total: 0,
      query,
      search_type: "semantic",
    };
  }
}

/**
 * SMART SEARCH: Keyword trước → AI fallback nếu không có kết quả
 */
export async function smartSearch(
  query: string,
  limit: number = 50
): Promise<{
  products: any[];
  total: number;
  searchType: "keyword" | "semantic";
}> {
  console.log("🔍 Starting SMART SEARCH for:", query);

  // Bước 1: Thử keyword search trước
  console.log("  → Step 1: Trying KEYWORD search...");
  const keywordResult = await keywordSearch(query, limit);

  if (keywordResult.total > 0) {
    console.log(
      `  ✓ Found ${keywordResult.total} products with KEYWORD search`
    );
    return {
      products: keywordResult.products,
      total: keywordResult.total,
      searchType: "keyword",
    };
  }

  // Bước 2: Nếu keyword không có kết quả → dùng AI
  console.log("  → Step 2: No results found. Trying AI SEMANTIC search...");
  const semanticResult = await semanticSearch(query, limit);

  if (semanticResult.total > 0) {
    console.log(
      `  ✓ Found ${semanticResult.total} products with AI SEMANTIC search`
    );

    // Fetch chi tiết sản phẩm từ backend bằng IDs
    const productIds = semanticResult.products.map((p) => p.id);
    const detailedProducts = await fetchProductsByIds(productIds);

    return {
      products: detailedProducts,
      total: semanticResult.total,
      searchType: "semantic",
    };
  }

  console.log("  ✗ No results found in both keyword and semantic search");
  return {
    products: [],
    total: 0,
    searchType: "keyword",
  };
}

/**
 * Lấy chi tiết sản phẩm từ backend API dựa trên IDs
 */
export async function fetchProductsByIds(ids: number[]) {
  if (ids.length === 0) return [];

  try {
    const params = new URLSearchParams({
      ids: ids.join(","),
    });

    const response = await fetch(
      `${BACKEND_API_URL}/products/by-ids?${params.toString()}`
    );

    if (!response.ok) {
      console.error(`Failed to fetch products by IDs: HTTP ${response.status}`);
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return Array.isArray(data) ? data : data.products || [];
  } catch (error) {
    console.error("Fetch products by IDs error:", error);
    return [];
  }
}
