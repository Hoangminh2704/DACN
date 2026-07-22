"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ProfileService_1 = require("../services/ProfileService");
const authMiddleware_1 = require("../middlewares/authMiddleware");
const router = (0, express_1.Router)();
const getUserId = (req) => {
    const authReq = req;
    return authReq.userId || '';
};
/**
 * GET /api/customer/profile
 * Get customer profile
 */
router.get('/', authMiddleware_1.authenticate, async (req, res) => {
    try {
        const userId = getUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'User not authenticated' });
        }
        const profile = await ProfileService_1.ProfileService.getProfile(userId);
        res.json({
            success: true,
            data: profile
        });
    }
    catch (error) {
        console.error('Get profile error:', error);
        res.status(error.message === 'User not found' ? 404 : 500).json({
            success: false,
            error: error.message || 'Failed to get profile'
        });
    }
});
/**
 * PUT /api/customer/profile
 * Update customer profile
 */
router.put('/', authMiddleware_1.authenticate, async (req, res) => {
    try {
        const userId = getUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'User not authenticated' });
        }
        const { fullName, phone, gender, dateOfBirth, avatar, occupation, interests } = req.body;
        const profile = await ProfileService_1.ProfileService.updateProfile(userId, {
            fullName,
            phone,
            gender,
            dateOfBirth,
            avatar,
            occupation,
            interests
        });
        res.json({
            success: true,
            data: profile,
            message: 'Profile updated successfully'
        });
    }
    catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update profile'
        });
    }
});
/**
 * POST /api/customer/profile/complete
 * Complete profile (mark as done and create welcome voucher)
 */
router.post('/complete', authMiddleware_1.authenticate, async (req, res) => {
    try {
        const userId = getUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'User not authenticated' });
        }
        const { fullName, phone, gender, dateOfBirth, avatar, occupation, interests } = req.body;
        const result = await ProfileService_1.ProfileService.completeProfileAndCreateVoucher(userId, {
            fullName,
            phone,
            gender,
            dateOfBirth,
            avatar,
            occupation,
            interests
        });
        if (!result.success) {
            return res.status(400).json(result);
        }
        res.json(result);
    }
    catch (error) {
        console.error('Complete profile error:', error);
        res.status(500).json({
            success: false,
            error: error.message || 'Failed to complete profile'
        });
    }
});
exports.default = router;
