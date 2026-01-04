"use strict";
/**
 * VectorSyncService - Sync products t      // Call Python chatbot webhook to sync to vector DB
      const response = await axios.post(
        `${CHATBOT_API_URL}/api/v2/sync`,
        {
          merchant_id: product.storeId,
          source_type: 'PRODUCT',
          source_id: product.id.toString(),
          action: 'add', // or 'update' - both work the same
          data: syncData,
        },
        {
          timeout: 5000, // 5 second timeout
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      console.log(`✅ Vector DB sync successful for product ${product.id}:`, response.data);
      return response.data;tor DB
 *
 * This service sends webhook notifications to the Python chatbot backend
 * to trigger vector database updates in real-time.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = __importDefault(require("axios"));
const CHATBOT_API_URL = process.env.CHATBOT_API_URL || "http://localhost:8000";
class VectorSyncService {
    /**
     * Sync product to Vector DB via Python chatbot webhook
     * This is called after creating/updating a product
     */
    async syncProductToVectorDB(product) {
        try {
            console.log(`🔄 Syncing product ${product.id} to Vector DB...`);
            const syncData = {
                storeId: product.storeId,
                productId: product.id,
                productName: product.productName,
                description: product.description,
                price: Number(product.price),
                category: product.category,
                attributes: product.attributes,
                variants: product.variants,
            };
            // Call Python chatbot sync endpoint
            const response = await axios_1.default.post(`${CHATBOT_API_URL}/api/v2/sync`, {
                action: "create",
                entityType: "product",
                storeId: product.storeId,
                entityId: product.id.toString(),
                data: syncData,
            }, {
                timeout: 5000, // 5 second timeout
                headers: {
                    "Content-Type": "application/json",
                },
            });
            console.log(`✅ Vector DB sync successful for product ${product.id}`);
            return response.data;
        }
        catch (error) {
            // Log error but don't throw - we don't want to fail product creation
            // if vector sync fails
            console.error(`❌ Vector DB sync failed for product ${product.id}:`, {
                message: error.message,
                response: error.response?.data,
                status: error.response?.status,
            });
            // Optional: You could queue this for retry later
            // await this.queueForRetry(product);
        }
    }
    /**
     * Delete product from Vector DB
     */
    async deleteProductFromVectorDB(storeId, productId) {
        try {
            console.log(`🗑️ Deleting product ${productId} from Vector DB...`);
            await axios_1.default.post(`${CHATBOT_API_URL}/api/v2/sync`, {
                merchant_id: storeId,
                source_type: "PRODUCT",
                source_id: productId.toString(),
                action: "delete",
            }, {
                timeout: 5000,
                headers: {
                    "Content-Type": "application/json",
                },
            });
            console.log(`✅ Product ${productId} deleted from Vector DB`);
        }
        catch (error) {
            console.error(`❌ Vector DB deletion failed for product ${productId}:`, {
                message: error.message,
                response: error.response?.data,
            });
        }
    }
    /**
     * Bulk sync products (useful for initial sync or re-indexing)
     */
    async bulkSyncProducts(storeId, products) {
        try {
            console.log(`🔄 Bulk syncing ${products.length} products for store ${storeId}...`);
            await axios_1.default.post(`${CHATBOT_API_URL}/api/v2/sync/bulk`, {
                storeId: storeId,
                products: products.map((p) => ({
                    productId: p.id,
                    productName: p.productName,
                    description: p.description,
                    price: Number(p.price),
                    category: p.category,
                    attributes: p.attributes,
                    variants: p.variants,
                })),
            }, {
                timeout: 30000, // 30 seconds for bulk operations
                headers: {
                    "Content-Type": "application/json",
                },
            });
            console.log(`✅ Bulk sync completed for ${products.length} products`);
        }
        catch (error) {
            console.error(`❌ Bulk sync failed:`, {
                message: error.message,
                response: error.response?.data,
            });
            throw error; // Re-throw for bulk operations as they're usually manual
        }
    }
}
exports.default = new VectorSyncService();
