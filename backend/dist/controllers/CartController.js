"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.CartController = void 0;
const CartService_1 = require("../services/CartService");
const catchAsync_1 = require("../utils/catchAsync");
const ApiResponse_1 = require("../utils/ApiResponse");
// ==========================================
// CART CONTROLLER - HTTP Request Handler Layer
// ==========================================
class CartController {
}
exports.CartController = CartController;
_a = CartController;
/**
 * GET /api/cart?storeId={storeId}
 * Get cart items filtered by store
 * CRITICAL: Requires storeId query parameter
 */
CartController.getCart = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const userId = req.userId;
    const storeId = req.query.storeId;
    // Validate required parameters
    if (!userId) {
        return ApiResponse_1.ApiResponse.error(res, "User not authenticated", 401);
    }
    if (!storeId) {
        return ApiResponse_1.ApiResponse.error(res, "storeId query parameter is required", 400);
    }
    // Fetch cart filtered by store
    const cart = await CartService_1.CartService.getCartByStore(userId, storeId);
    if (!cart) {
        // Return empty cart structure if no cart exists
        return ApiResponse_1.ApiResponse.success(res, {
            cart: {
                id: null,
                userId,
                items: [],
                createdAt: null,
                updatedAt: null,
            },
            itemCount: 0,
            total: 0,
        });
    }
    // Calculate total price
    const total = cart.items.reduce((sum, item) => {
        return sum + item.product.price * item.quantity;
    }, 0);
    return ApiResponse_1.ApiResponse.success(res, {
        cart,
        itemCount: cart.items.length,
        total,
    });
});
/**
 * GET /api/cart/full
 * Get full cart (all items from all stores)
 */
CartController.getFullCart = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const userId = req.userId;
    if (!userId) {
        return ApiResponse_1.ApiResponse.error(res, "User not authenticated", 401);
    }
    const cart = await CartService_1.CartService.getFullCart(userId);
    if (!cart) {
        return ApiResponse_1.ApiResponse.success(res, {
            cart: {
                id: null,
                userId,
                items: [],
                createdAt: null,
                updatedAt: null,
            },
            itemCount: 0,
            total: 0,
        });
    }
    // Calculate total
    const total = cart.items.reduce((sum, item) => {
        return sum + item.product.price * item.quantity;
    }, 0);
    return ApiResponse_1.ApiResponse.success(res, {
        cart,
        itemCount: cart.items.length,
        total,
    });
});
/**
 * POST /api/cart
 * Add item to cart or update quantity if exists
 */
CartController.addToCart = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const userId = req.userId;
    const { productId, quantity, selectedColor, selectedSize } = req.body;
    // Validate required parameters
    if (!userId) {
        return ApiResponse_1.ApiResponse.error(res, "User not authenticated", 401);
    }
    if (!productId || !quantity) {
        return ApiResponse_1.ApiResponse.error(res, "productId and quantity are required", 400);
    }
    if (quantity < 1) {
        return ApiResponse_1.ApiResponse.error(res, "Quantity must be at least 1", 400);
    }
    // Add to cart
    const cartItem = await CartService_1.CartService.addToCart(userId, productId, quantity, { selectedColor, selectedSize });
    return ApiResponse_1.ApiResponse.success(res, {
        item: cartItem,
        message: "Item added to cart successfully",
    }, undefined, 201);
});
/**
 * POST /api/cart/sync
 * Sync local storage cart to database
 * Used when user logs in with items in localStorage
 */
CartController.syncCart = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const userId = req.userId;
    const { items } = req.body;
    // Validate required parameters
    if (!userId) {
        return ApiResponse_1.ApiResponse.error(res, "User not authenticated", 401);
    }
    if (!items || !Array.isArray(items) || items.length === 0) {
        return ApiResponse_1.ApiResponse.error(res, "items array is required and must not be empty", 400);
    }
    // Validate each item
    for (const item of items) {
        if (!item.productId || !item.quantity) {
            return ApiResponse_1.ApiResponse.error(res, "Each item must have productId and quantity", 400);
        }
    }
    // Sync cart
    const syncResults = await CartService_1.CartService.syncLocalCart(userId, items);
    return ApiResponse_1.ApiResponse.success(res, {
        message: "Cart synced successfully",
        results: syncResults,
        summary: {
            added: syncResults.added.length,
            updated: syncResults.updated.length,
            failed: syncResults.failed.length,
        },
    });
});
/**
 * PATCH /api/cart/:itemId
 * Update cart item quantity
 */
CartController.updateQuantity = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const userId = req.userId;
    const itemId = req.params.itemId;
    const { quantity } = req.body;
    // Validate required parameters
    if (!userId) {
        return ApiResponse_1.ApiResponse.error(res, "User not authenticated", 401);
    }
    if (!itemId) {
        return ApiResponse_1.ApiResponse.error(res, "itemId is required", 400);
    }
    if (!quantity || quantity < 1) {
        return ApiResponse_1.ApiResponse.error(res, "quantity is required and must be at least 1", 400);
    }
    // Update quantity
    const updatedItem = await CartService_1.CartService.updateItemQuantity(itemId, quantity);
    return ApiResponse_1.ApiResponse.success(res, {
        item: updatedItem,
        message: "Cart item updated successfully",
    });
});
/**
 * DELETE /api/cart/:itemId
 * Remove item from cart
 */
CartController.removeItem = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const userId = req.userId;
    const itemId = req.params.itemId;
    // Validate required parameters
    if (!userId) {
        return ApiResponse_1.ApiResponse.error(res, "User not authenticated", 401);
    }
    if (!itemId) {
        return ApiResponse_1.ApiResponse.error(res, "itemId is required", 400);
    }
    // Remove item
    await CartService_1.CartService.removeItem(itemId);
    return ApiResponse_1.ApiResponse.success(res, {
        message: "Item removed from cart successfully",
    });
});
/**
 * DELETE /api/cart/clear
 * Clear all items from cart
 */
CartController.clearCart = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const userId = req.userId;
    if (!userId) {
        return ApiResponse_1.ApiResponse.error(res, "User not authenticated", 401);
    }
    const result = await CartService_1.CartService.clearCart(userId);
    return ApiResponse_1.ApiResponse.success(res, {
        message: `Cart cleared successfully. ${result.deleted} items removed.`,
        deletedCount: result.deleted,
    });
});
/**
 * DELETE /api/cart/clear/:storeId
 * Clear cart items for specific store
 */
CartController.clearCartByStore = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const userId = req.userId;
    const storeId = req.params.storeId;
    if (!userId) {
        return ApiResponse_1.ApiResponse.error(res, "User not authenticated", 401);
    }
    if (!storeId) {
        return ApiResponse_1.ApiResponse.error(res, "storeId is required", 400);
    }
    const result = await CartService_1.CartService.clearCartByStore(userId, storeId);
    return ApiResponse_1.ApiResponse.success(res, {
        message: `Cart cleared for store. ${result.deleted} items removed.`,
        deletedCount: result.deleted,
    });
});
/**
 * GET /api/cart/count?storeId={storeId}
 * Get cart items count for a specific store
 */
CartController.getCartCount = (0, catchAsync_1.catchAsync)(async (req, res, next) => {
    const userId = req.userId;
    const storeId = req.query.storeId;
    if (!userId) {
        return ApiResponse_1.ApiResponse.error(res, "User not authenticated", 401);
    }
    if (!storeId) {
        return ApiResponse_1.ApiResponse.error(res, "storeId query parameter is required", 400);
    }
    const count = await CartService_1.CartService.getCartCountByStore(userId, storeId);
    return ApiResponse_1.ApiResponse.success(res, {
        count,
        storeId,
    });
});
