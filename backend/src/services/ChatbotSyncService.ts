/**
 * Service gọi chatbot webhook để auto-sync data
 * Sử dụng khi:
 * - Tạo/cập nhật/xóa Product
 * - Tạo/cập nhật/xóa ShopPolicy
 */

import axios from 'axios';

const CHATBOT_API_URL = process.env.CHATBOT_API_URL || 'http://localhost:8000';

interface WebhookPayload {
    action: 'create' | 'update' | 'delete';
    entityType: 'product' | 'policy';
    storeId: string;
    entityId?: string;
}

export class ChatbotSyncService {
    /**
     * Trigger sync cho products của 1 shop
     */
    static async syncProducts(storeId: string, action: 'create' | 'update' | 'delete' = 'update') {
        try {
            const payload: WebhookPayload = {
                action,
                entityType: 'product',
                storeId,
            };

            const response = await axios.post(`${CHATBOT_API_URL}/webhook/sync`, payload, {
                timeout: 30000, // 30s timeout
            });

            return response.data;
        } catch (error) {
            return null;
        }
    }

    /**
     * Trigger sync cho policies của 1 shop
     */
    static async syncPolicies(storeId: string, action: 'create' | 'update' | 'delete' = 'update') {
        try {
            const payload: WebhookPayload = {
                action,
                entityType: 'policy',
                storeId,
            };

            const response = await axios.post(`${CHATBOT_API_URL}/webhook/sync`, payload, {
                timeout: 30000,
            });

            return response.data;
        } catch (error) {
            console.error(`Failed to sync chatbot policies for store ${storeId}:`, error);
            return null;
        }
    }

    /**
     * Health check chatbot API
     */
    static async healthCheck(): Promise<boolean> {
        try {
            const response = await axios.get(`${CHATBOT_API_URL}/health`, {
                timeout: 5000,
            });
            return response.data.status === 'healthy';
        } catch (error) {
            console.error('Chatbot health check failed:', error);
            return false;
        }
    }
}
