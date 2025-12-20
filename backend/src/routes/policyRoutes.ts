/**
 * Shop Policy Routes
 * /api/stores/:storeId/policies
 */

import { Router } from 'express';
import ShopPolicyController from '../controllers/ShopPolicyController';

const router = Router();

// Lấy tất cả policies của 1 shop
router.get('/:storeId/policies', ShopPolicyController.getPolicies.bind(ShopPolicyController));

// Tạo policy mới
router.post('/:storeId/policies', ShopPolicyController.createPolicy.bind(ShopPolicyController));

// Cập nhật policy
router.put('/:storeId/policies/:id', ShopPolicyController.updatePolicy.bind(ShopPolicyController));

// Xóa policy
router.delete('/:storeId/policies/:id', ShopPolicyController.deletePolicy.bind(ShopPolicyController));

export default router;
