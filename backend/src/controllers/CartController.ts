import { Response, NextFunction } from "express";
import { CartService } from "../services/CartService";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import { catchAsync } from "../utils/catchAsync";
import { ApiResponse } from "../utils/ApiResponse";

// ==========================================
// REQUEST BODY INTERFACES
// ==========================================
interface AddToCartBody {
  productId: number;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
}

interface SyncCartBody {
  items: Array<{
    productId: number;
    quantity: number;
    selectedColor?: string;
    selectedSize?: string;
  }>;
}

interface UpdateQuantityBody {
  quantity: number;
}

// ==========================================
// CART CONTROLLER - HTTP Request Handler Layer
// ==========================================
export class CartController {
  /**
   * GET /api/cart?storeId={storeId}
   * Get cart items filtered by store
   * CRITICAL: Requires storeId query parameter
   */
  static getCart = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const userId = req.userId;
      const storeId = req.query.storeId as string;

      // Validate required parameters
      if (!userId) {
        return ApiResponse.error(res, "User not authenticated", 401);
      }

      if (!storeId) {
        return ApiResponse.error(
          res,
          "storeId query parameter is required",
          400
        );
      }

      // Fetch cart filtered by store
      const cart = await CartService.getCartByStore(userId, storeId);

      if (!cart) {
        // Return empty cart structure if no cart exists
        return ApiResponse.success(res, {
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

      return ApiResponse.success(res, {
        cart,
        itemCount: cart.items.length,
        total,
      });
    }
  );

  /**
   * GET /api/cart/full
   * Get full cart (all items from all stores)
   */
  static getFullCart = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const userId = req.userId;

      if (!userId) {
        return ApiResponse.error(res, "User not authenticated", 401);
      }

      const cart = await CartService.getFullCart(userId);

      if (!cart) {
        return ApiResponse.success(res, {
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

      return ApiResponse.success(res, {
        cart,
        itemCount: cart.items.length,
        total,
      });
    }
  );

  /**
   * POST /api/cart
   * Add item to cart or update quantity if exists
   */
  static addToCart = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const userId = req.userId;
      const { productId, quantity, selectedColor, selectedSize } =
        req.body as AddToCartBody;

      // Validate required parameters
      if (!userId) {
        return ApiResponse.error(res, "User not authenticated", 401);
      }

      if (!productId || !quantity) {
        return ApiResponse.error(
          res,
          "productId and quantity are required",
          400
        );
      }

      if (quantity < 1) {
        return ApiResponse.error(
          res,
          "Quantity must be at least 1",
          400
        );
      }

      // Add to cart
      const cartItem = await CartService.addToCart(
        userId,
        productId,
        quantity,
        { selectedColor, selectedSize }
      );

      return ApiResponse.success(
        res,
        {
          item: cartItem,
          message: "Item added to cart successfully",
        },
        undefined,
        201
      );
    }
  );

  /**
   * POST /api/cart/sync
   * Sync local storage cart to database
   * Used when user logs in with items in localStorage
   */
  static syncCart = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const userId = req.userId;
      const { items } = req.body as SyncCartBody;

      // Validate required parameters
      if (!userId) {
        return ApiResponse.error(res, "User not authenticated", 401);
      }

      if (!items || !Array.isArray(items) || items.length === 0) {
        return ApiResponse.error(
          res,
          "items array is required and must not be empty",
          400
        );
      }

      // Validate each item
      for (const item of items) {
        if (!item.productId || !item.quantity) {
          return ApiResponse.error(
            res,
            "Each item must have productId and quantity",
            400
          );
        }
      }

      // Sync cart
      const syncResults = await CartService.syncLocalCart(userId, items);

      return ApiResponse.success(res, {
        message: "Cart synced successfully",
        results: syncResults,
        summary: {
          added: syncResults.added.length,
          updated: syncResults.updated.length,
          failed: syncResults.failed.length,
        },
      });
    }
  );

  /**
   * PATCH /api/cart/:itemId
   * Update cart item quantity (BOLA-protected: item must belong to requesting user)
   */
  static updateQuantity = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const userId = req.userId;
      const itemId = req.params.itemId;
      const { quantity } = req.body as UpdateQuantityBody;

      // Validate required parameters
      if (!userId) {
        return ApiResponse.error(res, "User not authenticated", 401);
      }

      if (!itemId) {
        return ApiResponse.error(res, "itemId is required", 400);
      }

      if (!quantity || quantity < 1) {
        return ApiResponse.error(
          res,
          "quantity is required and must be at least 1",
          400
        );
      }

      try {
        const updatedItem = await CartService.updateItemQuantity(
          itemId,
          quantity,
          userId
        );

        return ApiResponse.success(res, {
          item: updatedItem,
          message: "Cart item updated successfully",
        });
      } catch (err: any) {
        if (err.message.includes("does not belong to your cart") || err.message === "Cart item not found") {
          return ApiResponse.error(res, err.message, 403);
        }
        throw err;
      }
    }
  );

  /**
   * DELETE /api/cart/:itemId
   * Remove item from cart (BOLA-protected: item must belong to requesting user)
   */
  static removeItem = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const userId = req.userId;
      const itemId = req.params.itemId;

      if (!userId) {
        return ApiResponse.error(res, "User not authenticated", 401);
      }

      if (!itemId) {
        return ApiResponse.error(res, "itemId is required", 400);
      }

      try {
        await CartService.removeItem(itemId, userId);

        return ApiResponse.success(res, {
          message: "Item removed from cart successfully",
        });
      } catch (err: any) {
        if (err.message.includes("does not belong to your cart") || err.message === "Cart item not found") {
          return ApiResponse.error(res, err.message, 403);
        }
        throw err;
      }
    }
  );

  /**
   * DELETE /api/cart/clear
   * Clear all items from cart
   */
  static clearCart = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const userId = req.userId;

      if (!userId) {
        return ApiResponse.error(res, "User not authenticated", 401);
      }

      const result = await CartService.clearCart(userId);

      return ApiResponse.success(res, {
        message: `Cart cleared successfully. ${result.deleted} items removed.`,
        deletedCount: result.deleted,
      });
    }
  );

  /**
   * DELETE /api/cart/clear/:storeId
   * Clear cart items for specific store
   */
  static clearCartByStore = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const userId = req.userId;
      const storeId = req.params.storeId;

      if (!userId) {
        return ApiResponse.error(res, "User not authenticated", 401);
      }

      if (!storeId) {
        return ApiResponse.error(res, "storeId is required", 400);
      }

      const result = await CartService.clearCartByStore(userId, storeId);

      return ApiResponse.success(res, {
        message: `Cart cleared for store. ${result.deleted} items removed.`,
        deletedCount: result.deleted,
      });
    }
  );

  /**
   * GET /api/cart/count?storeId={storeId}
   * Get cart items count for a specific store
   */
  static getCartCount = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const userId = req.userId;
      const storeId = req.query.storeId as string;

      if (!userId) {
        return ApiResponse.error(res, "User not authenticated", 401);
      }

      if (!storeId) {
        return ApiResponse.error(
          res,
          "storeId query parameter is required",
          400
        );
      }

      const count = await CartService.getCartCountByStore(userId, storeId);

      return ApiResponse.success(res, {
        count,
        storeId,
      });
    }
  );
}
