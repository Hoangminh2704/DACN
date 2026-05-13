import { Request, Response } from "express";
import axios from "axios";
import prisma from "../utils/prisma";

const LORA_ENGINE_URL =
  process.env.LORA_ENGINE_URL || "http://localhost:8000/api/recommend";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PRODUCT_SELECT = {
  id: true,
  productName: true,
  category: true,
  price: true,
  oldPrice: true,
  imageUrl: true,
  link: true,
  quantity: true,
  stockStatus: true,
  description: true,
  ratingRate: true,
  ratingCount: true,
  createdAt: true,
};

async function getRecentKeywords(userId: string): Promise<string[]> {
  const recentItems = await prisma.orderItem.findMany({
    where: { order: { customerId: userId } },
    orderBy: { order: { createdAt: "desc" } },
    take: 3,
    select: { productName: true },
  });

  if (recentItems.length > 0) return recentItems.map((i) => i.productName);

  // Fallback: try to pull keywords from chat messages stored in order metadata
  const lastOrder = await prisma.order.findFirst({
    where: { customerId: userId },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });

  if (lastOrder) {
    // No separate chat table found — skip
    return [];
  }

  return [];
}

async function fetchProductDetails(
  ids: (string | number)[],
  storeId: string
) {
  const numericIds = ids
    .map((id) => (typeof id === "string" ? parseInt(id, 10) : id))
    .filter((id) => !isNaN(id));

  return prisma.product.findMany({
    where: { id: { in: numericIds }, storeId },
    select: PRODUCT_SELECT,
    take: 20,
  });
}

async function fallbackNewest(storeId: string, take: number) {
  return prisma.product.findMany({
    where: { storeId },
    orderBy: { createdAt: "desc" },
    select: PRODUCT_SELECT,
    take,
  });
}

export const getRecommendations = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { userId, storeId, limit } = req.query as {
      userId?: string;
      storeId?: string;
      limit?: string;
    };

    const take = Math.min(limit ? parseInt(limit, 10) : 6, 20);

    if (!storeId) {
      res.status(400).json({ error: "storeId is required" });
      return;
    }

    // Unauthenticated / no userId → return newest products
    if (!userId || !uuidRegex.test(userId)) {
      const products = await fallbackNewest(storeId, take);
      res.json({ products, source: "newest", isPersonalized: false });
      return;
    }

    // ── Gather user context from Prisma ──────────────────────────────────────
    const [user, purchasedProductIds] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { occupation: true, interests: true },
      }),
      prisma.orderItem
        .findMany({
          where: { order: { customerId: userId } },
          select: { productId: true },
        })
        .then((items) =>
          items
            .map((i) => i.productId)
            .filter((id): id is number => id !== null)
        ),
    ]);

    const occupation = user?.occupation ?? "";
    const interests = user?.interests ?? [];
    const recentKeywords = await getRecentKeywords(userId);

    // ── Call LoRA inference engine ──────────────────────────────────────────
    let recommendedProductIds: string[] = [];

    try {
      const loraPayload = {
        userId,
        occupation,
        interests: interests.join(", "),
        recentKeywords,
      };

      const loraResponse = await axios.post(LORA_ENGINE_URL, loraPayload, {
        timeout: 10_000,
        headers: { "Content-Type": "application/json" },
      });

      const data = loraResponse.data as {
        recommendedProductIds?: string[];
      };

      if (Array.isArray(data.recommendedProductIds)) {
        recommendedProductIds = data.recommendedProductIds;
      }
    } catch (loraErr) {
      console.error("[getRecommendations] LoRA engine error:", loraErr);
    }

    // ── Fall back to newest if LoRA returned nothing ─────────────────────────
    if (recommendedProductIds.length === 0) {
      const products = await fallbackNewest(storeId, take);
      res.json({ products, source: "newest", isPersonalized: false });
      return;
    }

    // ── Fetch full product details from Prisma ───────────────────────────────
    let products = await fetchProductDetails(recommendedProductIds, storeId);

    // ── Filter out already-purchased products ───────────────────────────────
    const purchasedSet = new Set(purchasedProductIds);
    const unPurchased = products.filter((p) => !purchasedSet.has(p.id));

    // ── Pad with newest if we filtered too many ──────────────────────────────
    if (unPurchased.length < take) {
      const purchasedFilter = Array.from(
        new Set([...products.map((p) => p.id), ...purchasedProductIds])
      );
      const padding = await prisma.product.findMany({
        where: { storeId, id: { notIn: [...purchasedFilter] } },
        orderBy: { createdAt: "desc" },
        select: PRODUCT_SELECT,
        take: take - unPurchased.length,
      });
      products = [...unPurchased, ...padding];
    } else {
      products = unPurchased.slice(0, take);
    }

    res.json({
      products,
      source: "ai_personalized",
      isPersonalized: true,
    });
  } catch (error) {
    console.error("[getRecommendations] error:", error);
    res.status(500).json({
      error: "INTERNAL_SERVER_ERROR",
      detail: (error as Error).message,
    });
  }
};
