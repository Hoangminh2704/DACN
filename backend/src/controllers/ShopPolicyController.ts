/**
 * Shop Policy Controller
 * Quản lý chính sách của từng shop (đổi trả, bảo hành, vận chuyển...)
 */

import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { ChatbotSyncService } from '../services/ChatbotSyncService';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';

export class ShopPolicyController {
    /**
     * GET /api/stores/:storeId/policies
     * Lấy tất cả policies của 1 shop
     */
    async getPolicies(req: Request, res: Response) {
        try {
            const { storeId } = req.params;

            const policies = await prisma.shopPolicy.findMany({
                where: { storeId, isActive: true },
                orderBy: { createdAt: 'desc' }
            });

            res.json(policies);
        } catch (error) {
            console.error('Error fetching policies:', error);
            res.status(500).json({ error: 'Failed to fetch policies' });
        }
    }

    /**
     * POST /api/stores/:storeId/policies
     * Tạo policy mới cho shop
     */
    async createPolicy(req: Request, res: Response) {
        try {
            const { storeId } = req.params;
            const { policyType, title, content, pdfUrl, description } = req.body;

            // Validation
            if (!title || !policyType) {
                return res.status(400).json({ error: 'Title and policyType are required' });
            }

            if (!content && !pdfUrl) {
                return res.status(400).json({ error: 'Either content or pdfUrl must be provided' });
            }

            const policy = await prisma.shopPolicy.create({
                data: {
                    storeId,
                    policyType,
                    title,
                    content,
                    pdfUrl,
                    description,
                    isActive: true
                }
            });

            // Trigger chatbot sync
            ChatbotSyncService.syncPolicies(storeId, 'create').catch(err =>
                console.error('Chatbot sync error:', err)
            );

            res.status(201).json(policy);
        } catch (error) {
            console.error('Error creating policy:', error);
            res.status(500).json({ error: 'Failed to create policy' });
        }
    }

    /**
     * PUT /api/stores/:storeId/policies/:id
     * Cập nhật policy (Cross-object guard)
     */
    async updatePolicy(req: Request, res: Response) {
        try {
            const { storeId, id } = req.params;
            const { policyType, title, content, pdfUrl, description, isActive } = req.body;

            // Cross-object mutation guard
            const existing = await prisma.shopPolicy.findUnique({ where: { id } });
            if (!existing) {
                return res.status(404).json({ error: 'Policy not found' });
            }
            if (existing.storeId !== storeId) {
                return res.status(403).json({ error: 'Forbidden — this policy does not belong to your store' });
            }

            const policy = await prisma.shopPolicy.update({
                where: { id, storeId },
                data: {
                    policyType,
                    title,
                    content,
                    pdfUrl,
                    description,
                    isActive
                }
            });

            // Trigger chatbot sync
            ChatbotSyncService.syncPolicies(storeId, 'update').catch(err =>
                console.error('Chatbot sync error:', err)
            );

            res.json(policy);
        } catch (error) {
            console.error('Error updating policy:', error);
            res.status(500).json({ error: 'Failed to update policy' });
        }
    }

    /**
     * DELETE /api/stores/:storeId/policies/:id
     * Xóa policy (Cross-object guard)
     */
    async deletePolicy(req: Request, res: Response) {
        try {
            const { storeId, id } = req.params;

            // Cross-object mutation guard
            const existing = await prisma.shopPolicy.findUnique({ where: { id } });
            if (!existing) {
                return res.status(404).json({ error: 'Policy not found' });
            }
            if (existing.storeId !== storeId) {
                return res.status(403).json({ error: 'Forbidden — this policy does not belong to your store' });
            }

            await prisma.shopPolicy.delete({
                where: { id, storeId }
            });

            // Trigger chatbot sync
            ChatbotSyncService.syncPolicies(storeId, 'delete').catch(err =>
                console.error('Chatbot sync error:', err)
            );

            res.json({ message: 'Policy deleted successfully' });
        } catch (error) {
            console.error('Error deleting policy:', error);
            res.status(500).json({ error: 'Failed to delete policy' });
        }
    }
}

export default new ShopPolicyController();
