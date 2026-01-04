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
            console.log("🔍 Checking Qdrant collection...");
            const qdrant = getQdrantClient();
            const collections = await qdrant.getCollections();
            const exists = collections.collections.some((c) => c.name === COLLECTION_NAME);
            if (!exists) {
                console.log("📦 Creating collection: " + COLLECTION_NAME);
                await qdrant.createCollection(COLLECTION_NAME, {
                    vectors: { size: VECTOR_SIZE, distance: "Cosine" },
                });
                await qdrant.createPayloadIndex(COLLECTION_NAME, {
                    field_name: "store_id",
                    field_schema: "keyword",
                });
                console.log("✅ Qdrant collection created with store_id index");
            }
            else {
                console.log("✅ Qdrant collection already exists");
            }
        }
        catch (error) {
            console.error("❌ Qdrant initialization error:", error);
        }
    }
    async generateEmbedding(text) {
        console.log("🤖 Generating embedding (" + text.length + " chars)...");
        const openai = getOpenAIClient();
        const response = await openai.embeddings.create({
            model: EMBEDDING_MODEL,
            input: text,
        });
        console.log("✅ Embedding generated (" +
            response.data[0].embedding.length +
            " dimensions)");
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
            console.log("🚀 Starting Qdrant sync for product: " + product.id);
            const productText = this.constructProductText(product);
            console.log("📝 Product text: " + productText.slice(0, 100) + "...");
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
            console.log("✅ Product " + product.id + " synced to Qdrant successfully");
        }
        catch (error) {
            console.error("❌ Vector sync failed for product " + product.id + ":", {
                message: error.message,
                stack: error.stack?.split("\n").slice(0, 3).join("\n"),
            });
        }
    }
    /**
     * Sync ALL products from a store to Qdrant
     * Use this to sync existing products that were created before real-time sync
     */
    async syncAllProductsForStore(products) {
        console.log(`🔄 Bulk syncing ${products.length} products to Qdrant...`);
        let success = 0;
        let failed = 0;
        for (const product of products) {
            try {
                await this.syncProductToVectorDB(product);
                success++;
                // Small delay to avoid rate limiting
                await new Promise((resolve) => setTimeout(resolve, 200));
            }
            catch (error) {
                failed++;
                console.error(`Failed to sync product ${product.id}`);
            }
        }
        console.log(`✅ Bulk sync complete: ${success} success, ${failed} failed`);
        return { success, failed };
    }
    async deleteProductFromVectorDB(productId) {
        try {
            console.log("🗑️ Deleting product " + productId + " from Qdrant...");
            const qdrant = getQdrantClient();
            await qdrant.delete(COLLECTION_NAME, {
                wait: true,
                points: [productId],
            });
            console.log("✅ Product " + productId + " deleted from Qdrant");
        }
        catch (error) {
            console.error("❌ Vector deletion failed for product " + productId + ":", {
                message: error.message,
            });
        }
    }
    async searchProducts(query, storeId, limit = 5) {
        try {
            console.log("🔍 Searching products: " + query + " for store " + storeId);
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
            console.log("✅ Found " + results.length + " products");
            return results.map((r) => ({ score: r.score, ...r.payload }));
        }
        catch (error) {
            console.error("❌ Search failed:", error.message);
            return [];
        }
    }
}
exports.default = new QdrantVectorService();
