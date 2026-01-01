"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const AddressService_1 = require("../services/AddressService");
const authMiddleware_1 = require("../middlewares/authMiddleware");
const router = (0, express_1.Router)();
// Middleware to get userId from authenticated token
const getUserId = (req) => {
    const authReq = req;
    return authReq.userId || '';
};
/**
 * GET /api/customer/addresses
 * Get all addresses for authenticated user
 */
router.get('/', authMiddleware_1.authenticate, async (req, res) => {
    try {
        const userId = getUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'User not authenticated' });
        }
        const addresses = await AddressService_1.AddressService.getAddresses(userId);
        res.json({
            success: true,
            data: addresses
        });
    }
    catch (error) {
        console.error('Get addresses error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get addresses'
        });
    }
});
/**
 * POST /api/customer/addresses
 * Create a new address
 */
router.post('/', authMiddleware_1.authenticate, async (req, res) => {
    try {
        const userId = getUserId(req);
        if (!userId) {
            return res.status(401).json({ error: 'User not authenticated' });
        }
        const { name, phone, province, district, ward, street, type, isDefault } = req.body;
        if (!name || !phone || !province || !district || !ward || !street) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields'
            });
        }
        const address = await AddressService_1.AddressService.createAddress(userId, {
            name,
            phone,
            province,
            district,
            ward,
            street,
            type: type || 'home',
            isDefault: isDefault || false
        });
        res.status(201).json({
            success: true,
            data: address
        });
    }
    catch (error) {
        console.error('Create address error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create address'
        });
    }
});
/**
 * PUT /api/customer/addresses/:id
 * Update an existing address
 */
router.put('/:id', authMiddleware_1.authenticate, async (req, res) => {
    try {
        const userId = getUserId(req);
        const addressId = req.params.id;
        if (!userId) {
            return res.status(401).json({ error: 'User not authenticated' });
        }
        const address = await AddressService_1.AddressService.updateAddress(addressId, userId, req.body);
        res.json({
            success: true,
            data: address
        });
    }
    catch (error) {
        console.error('Update address error:', error);
        res.status(error.message === 'Address not found or access denied' ? 404 : 500).json({
            success: false,
            error: error.message || 'Failed to update address'
        });
    }
});
/**
 * DELETE /api/customer/addresses/:id
 * Delete an address
 */
router.delete('/:id', authMiddleware_1.authenticate, async (req, res) => {
    try {
        const userId = getUserId(req);
        const addressId = req.params.id;
        if (!userId) {
            return res.status(401).json({ error: 'User not authenticated' });
        }
        await AddressService_1.AddressService.deleteAddress(addressId, userId);
        res.json({
            success: true,
            message: 'Address deleted successfully'
        });
    }
    catch (error) {
        console.error('Delete address error:', error);
        res.status(error.message === 'Address not found or access denied' ? 404 : 500).json({
            success: false,
            error: error.message || 'Failed to delete address'
        });
    }
});
/**
 * POST /api/customer/addresses/:id/set-default
 * Set an address as default
 */
router.post('/:id/set-default', authMiddleware_1.authenticate, async (req, res) => {
    try {
        const userId = getUserId(req);
        const addressId = req.params.id;
        if (!userId) {
            return res.status(401).json({ error: 'User not authenticated' });
        }
        const address = await AddressService_1.AddressService.setDefaultAddress(addressId, userId);
        res.json({
            success: true,
            data: address
        });
    }
    catch (error) {
        console.error('Set default address error:', error);
        res.status(error.message === 'Address not found or access denied' ? 404 : 500).json({
            success: false,
            error: error.message || 'Failed to set default address'
        });
    }
});
exports.default = router;
