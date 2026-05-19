/**
 * Shop Policy Routes
 * /api/stores/:storeId/policies
 */

import { Router } from 'express';
import ShopPolicyController from '../controllers/ShopPolicyController';
import { authenticate } from '../middlewares/authMiddleware';
import { ownershipGuard } from '../middlewares/ownershipGuard';

const router = Router();

// ===== READ OPERATIONS — Public =====
// GET /api/stores/:storeId/policies
router.get('/:storeId/policies', ShopPolicyController.getPolicies);

// ===== WRITE OPERATIONS — Protected =====
// POST /api/stores/:storeId/policies
router.post('/:storeId/policies', authenticate, ownershipGuard(), ShopPolicyController.createPolicy);

// PUT /api/stores/:storeId/policies/:id
router.put('/:storeId/policies/:id', authenticate, ownershipGuard(), ShopPolicyController.updatePolicy);

// DELETE /api/stores/:storeId/policies/:id
router.delete('/:storeId/policies/:id', authenticate, ownershipGuard(), ShopPolicyController.deletePolicy);

export default router;
