/**
 * QdrantVectorService - Real-time Product Embedding & Sync
 * Sync products to Qdrant Vector DB immediately after CRUD operations.
 * Uses OpenAI text-embedding-3-small for embeddings.
 */

import { QdrantClient } from "@qdrant/js-client-rest";
import OpenAI from "openai";

const COLLECTION_NAME = "products";
const EMBEDDING_MODEL = "text-embedding-3-small";
const VECTOR_SIZE = 1536;

let qdrantClient: QdrantClient | null = null;
let openaiClient: OpenAI | null = null;

function getQdrantClient(): QdrantClient {
  if (!qdrantClient) {
    qdrantClient = new QdrantClient({
      url: process.env.QDRANT_URL || "http://localhost:6333",
      apiKey: process.env.QDRANT_API_KEY || undefined,
      checkCompatibility: false,
      timeout: 5000, // 5s timeout — prevents server hang if Qdrant is unreachable
    });
  }
  return qdrantClient;
}

function getOpenAIClient(): OpenAI {
  if (!openaiClient) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY is not configured");
    }
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: 10000, // 10s timeout — prevents hanging if OpenAI is slow/unreachable
    });
  }
  return openaiClient;
}

interface Product {
  id: number;
  storeId: string;
  productName: string;
  description?: string | null;
  price: number;
  category?: string | null;
  imageUrl?: string | null;
  stockStatus?: string | null;
  attributes?: any;
  variants?: any;
}

class QdrantVectorService {
  async initializeCollection(): Promise<void> {
    try {
      const qdrant = getQdrantClient();
      const collections = await qdrant.getCollections();
      const exists = collections.collections.some(
        (c) => c.name === COLLECTION_NAME,
      );

      if (!exists) {
        await qdrant.createCollection(COLLECTION_NAME, {
          vectors: { size: VECTOR_SIZE, distance: "Cosine" },
        });
        await qdrant.createPayloadIndex(COLLECTION_NAME, {
          field_name: "store_id",
          field_schema: "keyword",
        });
      }
    } catch (error) {
      console.error("Qdrant initialization error:", error);
    }
  }

  private async generateEmbedding(text: string): Promise<number[]> {
    const openai = getOpenAIClient();
    const response = await openai.embeddings.create({
      model: EMBEDDING_MODEL,
      input: text,
    });
    return response.data[0].embedding;
  }

  private constructProductText(product: Product): string {
    const parts: string[] = [];
    parts.push("Name: " + product.productName);
    if (product.description) {
      parts.push("Desc: " + product.description.slice(0, 500));
    }
    parts.push("Price: " + product.price.toLocaleString("vi-VN") + "đ");
    if (product.category) {
      parts.push("Category: " + product.category);
    }
    if (product.stockStatus) {
      parts.push("Stock: " + product.stockStatus);
    }
    return parts.join(". ");
  }

  async syncProductToVectorDB(product: Product): Promise<void> {
    try {
      const productText = this.constructProductText(product);
      const embedding = await this.generateEmbedding(productText);

      const qdrant = getQdrantClient();
      await qdrant.upsert(COLLECTION_NAME, {
        wait: true,
        points: [
          {
            id: product.id,
            vector: embedding,
            payload: {
              product_id: product.id,
              store_id: product.storeId,
              name: product.productName,
              price: product.price,
              image_url: product.imageUrl || "",
              description: product.description || "",
              category: product.category || "",
              stock_status: product.stockStatus || "IN_STOCK",
              indexed_at: new Date().toISOString(),
            },
          },
        ],
      });
    } catch (error: any) {
      console.error("Vector sync failed for product " + product.id + ":", {
        message: error.message,
        stack: error.stack?.split("\n").slice(0, 3).join("\n"),
      });
    }
  }

  async syncAllProductsForStore(
    products: Product[],
  ): Promise<{ success: number; failed: number }> {
    let success = 0;
    let failed = 0;

    for (const product of products) {
      try {
        await this.syncProductToVectorDB(product);
        success++;
        await new Promise((resolve) => setTimeout(resolve, 200));
      } catch (error) {
        failed++;
      }
    }

    return { success, failed };
  }

  async deleteProductFromVectorDB(productId: number): Promise<void> {
    try {
      const qdrant = getQdrantClient();
      await qdrant.delete(COLLECTION_NAME, {
        wait: true,
        points: [productId],
      });
    } catch (error: any) {
      console.error("Vector deletion failed for product " + productId + ":", {
        message: error.message,
      });
    }
  }

  async getSimilarProducts(
    productId: string | number,
    storeId: string,
    limit = 4,
  ) {
    try {
      // Sử dụng API recommend chuẩn của Qdrant JS Client
      const qdrant = getQdrantClient();
      const results = await qdrant.recommend(COLLECTION_NAME, {
        positive: [productId], // Lấy Vector của sản phẩm này làm gốc để tìm kiếm
        limit: limit,
        filter: {
          must: [
            {
              key: "store_id",
              match: { value: storeId }, // Bắt buộc phải cùng cửa hàng
            },
          ],
        },
      });

      // Qdrant recommend trả về thẳng một mảng (array), ta thêm : any cho biến p để fix lỗi TypeScript
      return results.map((p: any) => ({
        id: p.id,
        payload: p.payload,
        score: p.score,
      }));
    } catch (error) {
      console.error("Lỗi khi tìm sản phẩm tương tự trên Qdrant:", error);
      return []; // Trả về mảng rỗng nếu lỗi để hệ thống tự động Fallback
    }
  }
}

export default new QdrantVectorService();
