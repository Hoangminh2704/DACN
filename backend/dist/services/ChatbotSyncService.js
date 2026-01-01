"use strict";
/**
 * Service gọi chatbot webhook để auto-sync data
 * Sử dụng khi:
 * - Tạo/cập nhật/xóa Product
 * - Tạo/cập nhật/xóa ShopPolicy
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatbotSyncService = void 0;
const axios_1 = __importDefault(require("axios"));
const CHATBOT_API_URL = process.env.CHATBOT_API_URL || 'http://localhost:8000';
class ChatbotSyncService {
    /**
     * Trigger sync cho products của 1 shop
     */
    static async syncProducts(storeId, action = 'update') {
        try {
            console.log(`🔄 Triggering chatbot product sync for store: ${storeId}`);
            const payload = {
                action,
                entityType: 'product',
                storeId,
            };
            const response = await axios_1.default.post(`${CHATBOT_API_URL}/webhook/sync`, payload, {
                timeout: 30000, // 30s timeout
            });
            console.log(`✅ Chatbot sync response:`, response.data);
            return response.data;
        }
        catch (error) {
            console.error(`❌ Failed to sync chatbot for store ${storeId}:`, error);
            // Don't throw - không muốn block main process nếu chatbot lỗi
            return null;
        }
    }
    /**
     * Trigger sync cho policies của 1 shop
     */
    static async syncPolicies(storeId, action = 'update') {
        try {
            console.log(`🔄 Triggering chatbot policy sync for store: ${storeId}`);
            const payload = {
                action,
                entityType: 'policy',
                storeId,
            };
            const response = await axios_1.default.post(`${CHATBOT_API_URL}/webhook/sync`, payload, {
                timeout: 30000,
            });
            console.log(`✅ Chatbot policy sync response:`, response.data);
            return response.data;
        }
        catch (error) {
            console.error(`❌ Failed to sync chatbot policies for store ${storeId}:`, error);
            return null;
        }
    }
    /**
     * Health check chatbot API
     */
    static async healthCheck() {
        try {
            const response = await axios_1.default.get(`${CHATBOT_API_URL}/health`, {
                timeout: 5000,
            });
            return response.data.status === 'healthy';
        }
        catch (error) {
            console.error('❌ Chatbot health check failed:', error);
            return false;
        }
    }
}
exports.ChatbotSyncService = ChatbotSyncService;
