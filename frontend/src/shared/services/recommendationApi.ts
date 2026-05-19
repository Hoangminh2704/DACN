const RECOMMEND_API_BASE = "http://localhost:8000";

export interface RecommendationProduct {
  id: number;
  productName: string;
  category: string | null;
  price: number;
  oldPrice: number | null;
  imageUrl: string | null;
  link: string | null;
  quantity: number;
  stockStatus: string;
  description: string | null;
  ratingRate: number | null;
  ratingCount: number | null;
  createdAt: string;
  score?: number;
}

export interface RecommendationResponse {
  keywords: string[];
  products: RecommendationProduct[];
  total: number;
  source: string;
  isPersonalized: boolean;
}

export interface RecommendationProfile {
  occupation?: string;
  interests?: string;
  recentKeywords?: string[];
}

/**
 * Get personalized product recommendations for a user.
 *
 * Only sends userId + storeId. The chatbot_backend is responsible for:
 *   1. Fetching user profile from Node backend
 *   2. Running LoRA → RAG pipeline if user has profile OR orders
 *   3. Falling back to newest products if no profile/orders or RAG finds nothing
 *
 * Source values:
 *   "no_profile"        – user has no occupation/interests AND no orders → newest products
 *   "ai_personalized"   – LoRA keywords + RAG returned products
 *   "rag_empty"         – LoRA returned keywords but RAG found 0 products
 *   "newest_fallback"   – fallback to newest products
 */
export const getRecommendations = async (
  storeId: string,
  userId?: string,
  profile?: RecommendationProfile,
): Promise<RecommendationResponse> => {
  const payload = {
    storeId,
    userId: userId ?? "",
    limit: 6,
    occupation: profile?.occupation || "",
    interests: profile?.interests || "",
    recentKeywords: profile?.recentKeywords || [],
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(`${RECOMMEND_API_BASE}/recommend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(
        `Failed to fetch recommendations: ${response.statusText}`,
      );
    }

    return response.json();
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
};
