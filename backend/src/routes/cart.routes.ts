import { Router } from "express";
import { CartController } from "../controllers/CartController";
import { authenticate } from "../middlewares/authMiddleware";

// ==========================================
// CART ROUTES - API Endpoint Definitions
// ==========================================
const router = Router();

// ==========================================
// ALL ROUTES REQUIRE AUTHENTICATION
// ==========================================
// Apply authentication middleware to all cart routes
router.use(authenticate);

// ==========================================
// CART ENDPOINTS
// ==========================================

/**
 * GET /api/cart?storeId={storeId}
 * Get cart items filtered by specific store
 * CRITICAL: storeId query parameter is REQUIRED
 *
 * Query Parameters:
 * - storeId: string (required) - Store ID to filter cart items
 *
 * Response:
 * - cart: Cart object with filtered items
 * - itemCount: number of items in cart
 * - total: total price of all items
 */
router.get("/", CartController.getCart);

/**
 * GET /api/cart/full
 * Get full cart (all items from all stores)
 *
 * Response:
 * - cart: Cart object with all items
 * - itemCount: number of items
 * - total: total price
 */
router.get("/full", CartController.getFullCart);

/**
 * GET /api/cart/count?storeId={storeId}
 * Get cart items count for a specific store
 * Useful for displaying cart badge on frontend
 *
 * Query Parameters:
 * - storeId: string (required)
 *
 * Response:
 * - count: number of items
 * - storeId: string
 */
router.get("/count", CartController.getCartCount);

/**
 * POST /api/cart
 * Add item to cart or update quantity if exists
 *
 * Request Body:
 * - productId: number (required)
 * - quantity: number (required, min: 1)
 * - selectedColor: string (optional)
 * - selectedSize: string (optional)
 *
 * Response:
 * - item: CartItem object
 * - message: success message
 */
router.post("/", CartController.addToCart);

/**
 * POST /api/cart/sync
 * Sync local storage cart to database
 * Used when user logs in with items in localStorage
 *
 * Request Body:
 * - items: Array<CartItemData> (required)
 *   - productId: number
 *   - quantity: number
 *   - selectedColor: string (optional)
 *   - selectedSize: string (optional)
 *
 * Response:
 * - message: success message
 * - results: { added, updated, failed }
 * - summary: count summary
 */
router.post("/sync", CartController.syncCart);

/**
 * PATCH /api/cart/:itemId
 * Update cart item quantity
 *
 * URL Parameters:
 * - itemId: string (required)
 *
 * Request Body:
 * - quantity: number (required, min: 1)
 *
 * Response:
 * - item: Updated CartItem object
 * - message: success message
 */
router.patch("/:itemId", CartController.updateQuantity);

/**
 * DELETE /api/cart/:itemId
 * Remove specific item from cart
 *
 * URL Parameters:
 * - itemId: string (required)
 *
 * Response:
 * - message: success message
 */
router.delete("/:itemId", CartController.removeItem);

/**
 * DELETE /api/cart/clear
 * Clear all items from cart (all stores)
 *
 * Response:
 * - message: success message
 * - deletedCount: number of items removed
 */
router.delete("/clear", CartController.clearCart);

/**
 * DELETE /api/cart/clear/:storeId
 * Clear cart items for specific store only
 * Used after checkout for a specific store
 *
 * URL Parameters:
 * - storeId: string (required)
 *
 * Response:
 * - message: success message
 * - deletedCount: number of items removed
 */
router.delete("/clear/:storeId", CartController.clearCartByStore);

// ==========================================
// EXPORT
// ==========================================
export default router;
