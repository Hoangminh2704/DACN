import { Router, Request, Response } from 'express';
import { ProfileService } from '../services/ProfileService';
import { authenticate, AuthenticatedRequest } from '../middlewares/authMiddleware';

const router = Router();

const getUserId = (req: Request): string => {
    const authReq = req as AuthenticatedRequest;
    return authReq.userId || '';
};

/**
 * GET /api/customer/profile
 * Get customer profile
 */
router.get('/', authenticate, async (req: Request, res: Response) => {
    try {
        const userId = getUserId(req);

        if (!userId) {
            return res.status(401).json({ error: 'User not authenticated' });
        }

        const profile = await ProfileService.getProfile(userId);

        res.json({
            success: true,
            data: profile
        });
    } catch (error: any) {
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
router.put('/', authenticate, async (req: Request, res: Response) => {
    try {
        const userId = getUserId(req);

        if (!userId) {
            return res.status(401).json({ error: 'User not authenticated' });
        }

        const { fullName, phone, gender, dateOfBirth, avatar } = req.body;

        const profile = await ProfileService.updateProfile(userId, {
            fullName,
            phone,
            gender,
            dateOfBirth,
            avatar
        });

        res.json({
            success: true,
            data: profile,
            message: 'Profile updated successfully'
        });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update profile'
        });
    }
});

export default router;
