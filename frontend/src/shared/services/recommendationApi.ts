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
  source: "ai_personalized" | "newest" | "none" | "embed_error" | "qdrant_error";
  isPersonalized: boolean;
}

export interface UserProfile {
  occupation?: string;
  interests?: string;
  recentKeywords?: string[];
}

export const getRecommendations = async (
  storeId: string,
  userId?: string,
  profile?: UserProfile
): Promise<RecommendationResponse> => {
  const payload = {
    storeId,
    userId: userId ?? "",
    occupation: profile?.occupation ?? "",
    interests: profile?.interests ?? "",
    recentKeywords: profile?.recentKeywords ?? [],
    limit: 6,
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${RECOMMEND_API_BASE}/recommend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Failed to fetch recommendations: ${response.statusText}`);
    }

    return response.json();
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
};
