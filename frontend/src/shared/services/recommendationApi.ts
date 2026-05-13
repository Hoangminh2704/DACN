const API_BASE_URL = "http://localhost:4000/api";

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
}

export interface RecommendationResponse {
  products: RecommendationProduct[];
  source: "ai_personalized" | "newest";
  isPersonalized: boolean;
}

const getAuthToken = (): string | null => {
  return localStorage.getItem("auth_token");
};

export const getRecommendations = async (
  storeId: string,
  userId?: string
): Promise<RecommendationResponse> => {
  const token = getAuthToken();
  const params: Record<string, string> = { storeId };
  if (userId) params.userId = userId;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const response = await fetch(
    `${API_BASE_URL}/recommendations?${new URLSearchParams(params)}`,
    { headers }
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch recommendations: ${response.statusText}`);
  }

  return response.json();
};
