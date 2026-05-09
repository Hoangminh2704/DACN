"use strict";
/**
 * QdrantVectorService - Real-time Product Embedding & Sync
 * Sync products to Qdrant Vector DB immediately after CRUD operations.
 * Uses OpenAI text-embedding-3-small for embeddings.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const js_client_rest_1 = require("@qdrant/js-client-rest");
const openai_1 = __importDefault(require("openai"));
const COLLECTION_NAME = "products";
const EMBEDDING_MODEL = "text-embedding-3-small";
const VECTOR_SIZE = 1536;
let qdrantClient = null;
let openaiClient = null;
function getQdrantClient() {
    if (!qdrantClient) {
        qdrantClient = new js_client_rest_1.QdrantClient({
            url: process.env.QDRANT_URL || "http://localhost:6333",
            apiKey: process.env.QDRANT_API_KEY || undefined,
            checkCompatibility: false,
        });
    }
    return qdrantClient;
}
function getOpenAIClient() {
    if (!openaiClient) {
        if (!process.env.OPENAI_API_KEY) {
            throw new Error("OPENAI_API_KEY is not configured");
        }
        openaiClient = new openai_1.default({
            apiKey: process.env.OPENAI_API_KEY,
        });
    }
    return openaiClient;
}
class QdrantVectorService {
    async initializeCollection() {
        try {
            const qdrant = getQdrantClient();
            const collections = await qdrant.getCollections();
            const exists = collections.collections.some((c) => c.name === COLLECTION_NAME);
            if (!exists) {
                await qdrant.createCollection(COLLECTION_NAME, {
                    vectors: { size: VECTOR_SIZE, distance: "Cosine" },
                });
                await qdrant.createPayloadIndex(COLLECTION_NAME, {
                    field_name: "store_id",
                    field_schema: "keyword",
                });
            }
        }
        catch (error) {
            console.error("Qdrant initialization error:", error);
        }
    }
    async generateEmbedding(text) {
        const openai = getOpenAIClient();
        const response = await openai.embeddings.create({
            model: EMBEDDING_MODEL,
            input: text,
        });
        return response.data[0].embedding;
    }
    constructProductText(product) {
        const parts = [];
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
    async syncProductToVectorDB(product) {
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
        }
        catch (error) {
            console.error("Vector sync failed for product " + product.id + ":", {
                message: error.message,
                stack: error.stack?.split("\n").slice(0, 3).join("\n"),
            });
        }
    }
    async syncAllProductsForStore(products) {
        let success = 0;
        let failed = 0;
        for (const product of products) {
            try {
                await this.syncProductToVectorDB(product);
                success++;
                await new Promise((resolve) => setTimeout(resolve, 200));
            }
            catch (error) {
                failed++;
            }
        }
        return { success, failed };
    }
    async deleteProductFromVectorDB(productId) {
        try {
            const qdrant = getQdrantClient();
            await qdrant.delete(COLLECTION_NAME, {
                wait: true,
                points: [productId],
            });
        }
        catch (error) {
            console.error("Vector deletion failed for product " + productId + ":", {
                message: error.message,
            });
        }
    }
    async searchProducts(query, storeId, limit = 5) {
        try {
            const queryEmbedding = await this.generateEmbedding(query);
            const qdrant = getQdrantClient();
            const results = await qdrant.search(COLLECTION_NAME, {
                vector: queryEmbedding,
                limit,
                filter: {
                    must: [{ key: "store_id", match: { value: storeId } }],
                },
                with_payload: true,
            });
            return results.map((r) => ({ score: r.score, ...r.payload }));
        }
        catch (error) {
            console.error("Search failed:", error.message);
            return [];
        }
    }
    /**
     * Get similar products using Qdrant's Recommend API.
     * Uses the current product's vector as the positive example.
     * Filters by store_id to enforce multi-tenant isolation.
     */
    // async getSimilarProducts(
    //   productId: number,
    //   storeId: string,
    //   limit: number = 4,
    // ): Promise<any[]> {
    //   try {
    //     const qdrant = getQdrantClient();
    //     const results = await qdrant.queryPoints(COLLECTION_NAME, {
    //       query: {
    //         prefetch: [
    //           {
    //             prefetch: {
    //               filter: {
    //                 must: [{ key: "product_id", match: { value: productId } }],
    //               },
    //               limit: 1,
    //             },
    //           },
    //         ],
    //         method: "recommend",
    //       },
    //       limit,
    //       filter: {
    //         must: [
    //           { key: "store_id", match: { value: storeId } },
    //           // Exclude the product itself from recommendations
    //           { key: "product_id", match: { value: productId }, should: "must_not" },
    //         ],
    //         must_not: [{ key: "product_id", match: { value: productId } }],
    //       },
    //       with_payload: true,
    //     });
    //     return results.points.map((p) => ({
    //       id: p.payload?.product_id,
    //       score: p.score,
    //       ...p.payload,
    //     }));
    //   } catch (error: any) {
    //     console.error("Recommend failed:", error.message);
    //     return [];
    //   }
    // }
    async getSimilarProducts(productId, storeId, limit = 4) {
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
            return results.map((p) => ({
                id: p.id,
                payload: p.payload,
                score: p.score,
            }));
        }
        catch (error) {
            console.error("Lỗi khi tìm sản phẩm tương tự trên Qdrant:", error);
            return []; // Trả về mảng rỗng nếu lỗi để hệ thống tự động Fallback
        }
    }
}
exports.default = new QdrantVectorService();
