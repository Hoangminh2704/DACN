"use strict";
/**
 * VectorSyncService - Sync products to the Python chatbot backend.
 * This service sends webhook requests for product create/update/delete.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = __importDefault(require("axios"));
const CHATBOT_API_URL = process.env.CHATBOT_API_URL || "http://localhost:8000";
class VectorSyncService {
    async syncProductToVectorDB(product) {
        try {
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
            await axios_1.default.post(`${CHATBOT_API_URL}/api/v2/sync`, {
                action: "create",
                entityType: "product",
                storeId: product.storeId,
                entityId: product.id.toString(),
                data: syncData,
            }, {
                timeout: 5000,
                headers: {
                    "Content-Type": "application/json",
                },
            });
        }
        catch (error) {
            console.error(`Vector DB sync failed for product ${product.id}:`, {
                message: error.message,
                response: error.response?.data,
                status: error.response?.status,
            });
        }
    }
    async deleteProductFromVectorDB(storeId, productId) {
        try {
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
        }
        catch (error) {
            console.error(`Vector DB deletion failed for product ${productId}:`, {
                message: error.message,
                response: error.response?.data,
            });
        }
    }
    async bulkSyncProducts(storeId, products) {
        try {
            await axios_1.default.post(`${CHATBOT_API_URL}/api/v2/sync/bulk`, {
                storeId,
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
                timeout: 30000,
                headers: {
                    "Content-Type": "application/json",
                },
            });
        }
        catch (error) {
            console.error("Bulk sync failed:", {
                message: error.message,
                response: error.response?.data,
            });
            throw error;
        }
    }
}
exports.default = new VectorSyncService();
