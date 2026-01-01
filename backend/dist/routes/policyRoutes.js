"use strict";
/**
 * Shop Policy Routes
 * /api/stores/:storeId/policies
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ShopPolicyController_1 = __importDefault(require("../controllers/ShopPolicyController"));
const router = (0, express_1.Router)();
// Lấy tất cả policies của 1 shop
router.get('/:storeId/policies', ShopPolicyController_1.default.getPolicies.bind(ShopPolicyController_1.default));
// Tạo policy mới
router.post('/:storeId/policies', ShopPolicyController_1.default.createPolicy.bind(ShopPolicyController_1.default));
// Cập nhật policy
router.put('/:storeId/policies/:id', ShopPolicyController_1.default.updatePolicy.bind(ShopPolicyController_1.default));
// Xóa policy
router.delete('/:storeId/policies/:id', ShopPolicyController_1.default.deletePolicy.bind(ShopPolicyController_1.default));
exports.default = router;
