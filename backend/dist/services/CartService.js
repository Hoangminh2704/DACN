"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CartService = void 0;
const prisma_1 = __importDefault(require("../utils/prisma"));
// ==========================================
// CART SERVICE - Business Logic Layer
// ==========================================
class CartService {
    /**
     * Add item to cart or update quantity if exists
     * Validates stock availability before adding
     */
    static async addToCart(userId, productId, quantity, options) {
        // 1. Validate product exists and check stock
        const product = await prisma_1.default.product.findUnique({
            where: { id: productId },
            select: { quantity: true, productName: true, storeId: true },
        });
        if (!product) {
            throw new Error("Product not found");
        }
        if (product.quantity < quantity) {
            throw new Error(`Insufficient stock. Only ${product.quantity} items available`);
        }
        // 2. Get or create user's cart
        let cart = await prisma_1.default.cart.findUnique({
            where: { userId },
            include: { items: true },
        });
        if (!cart) {
            cart = await prisma_1.default.cart.create({
                data: { userId },
                include: { items: true },
            });
        }
        // 3. Check if item already exists with same options
        const selectedColor = options?.selectedColor ?? null;
        const selectedSize = options?.selectedSize ?? null;
        const existingItem = await prisma_1.default.cartItem.findFirst({
            where: {
                cartId: cart.id,
                productId,
                selectedColor,
                selectedSize,
            },
        });
        if (existingItem) {
            // Update existing item - increment quantity
            const newQuantity = existingItem.quantity + quantity;
            // Validate total quantity doesn't exceed stock
            if (newQuantity > product.quantity) {
                throw new Error(`Cannot add ${quantity} more items. Stock limit: ${product.quantity}, current in cart: ${existingItem.quantity}`);
            }
            const updatedItem = await prisma_1.default.cartItem.update({
                where: { id: existingItem.id },
                data: { quantity: newQuantity },
                include: {
                    product: {
                        select: {
                            id: true,
                            productName: true,
                            price: true,
                            imageUrl: true,
                            quantity: true,
                            storeId: true,
                        },
                    },
                },
            });
            return updatedItem;
        }
        else {
            // Create new cart item
            const newItem = await prisma_1.default.cartItem.create({
                data: {
                    cartId: cart.id,
                    productId,
                    quantity,
                    selectedColor: selectedColor,
                    selectedSize: selectedSize,
                },
                include: {
                    product: {
                        select: {
                            id: true,
                            productName: true,
                            price: true,
                            imageUrl: true,
                            quantity: true,
                            storeId: true,
                        },
                    },
                },
            });
            return newItem;
        }
    }
    /**
     * CRITICAL METHOD: Get cart filtered by store
     * Returns only items from the specified store
     */
    static async getCartByStore(userId, storeId) {
        const cart = await prisma_1.default.cart.findUnique({
            where: { userId },
            include: {
                items: {
                    where: {
                        product: {
                            storeId: storeId, // CRITICAL FILTER: Only items from this store
                        },
                    },
                    include: {
                        product: {
                            select: {
                                id: true,
                                productName: true,
                                price: true,
                                imageUrl: true,
                                quantity: true,
                                storeId: true,
                            },
                        },
                    },
                    orderBy: {
                        createdAt: "desc",
                    },
                },
            },
        });
        return cart;
    }
    /**
     * Get full cart (all items from all stores)
     * Used for general cart management
     */
    static async getFullCart(userId) {
        const cart = await prisma_1.default.cart.findUnique({
            where: { userId },
            include: {
                items: {
                    include: {
                        product: {
                            select: {
                                id: true,
                                productName: true,
                                price: true,
                                imageUrl: true,
                                quantity: true,
                                storeId: true,
                            },
                        },
                    },
                    orderBy: {
                        createdAt: "desc",
                    },
                },
            },
        });
        return cart;
    }
    /**
     * Update cart item quantity
     * Validates stock limit
     */
    static async updateItemQuantity(itemId, quantity) {
        if (quantity < 1) {
            throw new Error("Quantity must be at least 1");
        }
        // Get item with product info
        const item = await prisma_1.default.cartItem.findUnique({
            where: { id: itemId },
            include: {
                product: {
                    select: { quantity: true, productName: true },
                },
            },
        });
        if (!item) {
            throw new Error("Cart item not found");
        }
        // Validate stock
        if (quantity > item.product.quantity) {
            throw new Error(`Cannot set quantity to ${quantity}. Only ${item.product.quantity} items available`);
        }
        // Update quantity
        const updatedItem = await prisma_1.default.cartItem.update({
            where: { id: itemId },
            data: { quantity },
            include: {
                product: {
                    select: {
                        id: true,
                        productName: true,
                        price: true,
                        imageUrl: true,
                        quantity: true,
                        storeId: true,
                    },
                },
            },
        });
        return updatedItem;
    }
    /**
     * Remove item from cart
     */
    static async removeItem(itemId) {
        const deletedItem = await prisma_1.default.cartItem.delete({
            where: { id: itemId },
        });
        return deletedItem;
    }
    /**
     * Sync local storage cart to database
     * Merges items from localStorage into DB when user logs in
     */
    static async syncLocalCart(userId, localItems) {
        return await prisma_1.default.$transaction(async (tx) => {
            // 1. Get or create user's cart
            let cart = await tx.cart.findUnique({
                where: { userId },
                include: { items: true },
            });
            if (!cart) {
                cart = await tx.cart.create({
                    data: { userId },
                    include: { items: true },
                });
            }
            const syncResults = {
                added: [],
                updated: [],
                failed: [],
            };
            // 2. Process each local item
            for (const localItem of localItems) {
                try {
                    // Validate product exists and has stock
                    const product = await tx.product.findUnique({
                        where: { id: localItem.productId },
                        select: { quantity: true, productName: true },
                    });
                    if (!product) {
                        syncResults.failed.push({
                            productId: localItem.productId,
                            reason: "Product not found",
                        });
                        continue;
                    }
                    if (product.quantity < localItem.quantity) {
                        syncResults.failed.push({
                            productId: localItem.productId,
                            reason: `Insufficient stock. Only ${product.quantity} available`,
                        });
                        continue;
                    }
                    // Check if item already exists in DB cart
                    const syncSelectedColor = localItem.selectedColor ?? null;
                    const syncSelectedSize = localItem.selectedSize ?? null;
                    const existingItem = await tx.cartItem.findFirst({
                        where: {
                            cartId: cart.id,
                            productId: localItem.productId,
                            selectedColor: syncSelectedColor,
                            selectedSize: syncSelectedSize,
                        },
                    });
                    if (existingItem) {
                        // Merge quantities
                        const newQuantity = existingItem.quantity + localItem.quantity;
                        // Validate merged quantity doesn't exceed stock
                        if (newQuantity > product.quantity) {
                            syncResults.failed.push({
                                productId: localItem.productId,
                                reason: `Cannot merge. Total would exceed stock limit (${product.quantity})`,
                            });
                            continue;
                        }
                        const updated = await tx.cartItem.update({
                            where: { id: existingItem.id },
                            data: { quantity: newQuantity },
                            include: {
                                product: {
                                    select: {
                                        id: true,
                                        productName: true,
                                        price: true,
                                        imageUrl: true,
                                        quantity: true,
                                        storeId: true,
                                    },
                                },
                            },
                        });
                        syncResults.updated.push(updated);
                    }
                    else {
                        // Add new item
                        const added = await tx.cartItem.create({
                            data: {
                                cartId: cart.id,
                                productId: localItem.productId,
                                quantity: localItem.quantity,
                                selectedColor: syncSelectedColor,
                                selectedSize: syncSelectedSize,
                            },
                            include: {
                                product: {
                                    select: {
                                        id: true,
                                        productName: true,
                                        price: true,
                                        imageUrl: true,
                                        quantity: true,
                                        storeId: true,
                                    },
                                },
                            },
                        });
                        syncResults.added.push(added);
                    }
                }
                catch (error) {
                    syncResults.failed.push({
                        productId: localItem.productId,
                        reason: error instanceof Error ? error.message : "Unknown error",
                    });
                }
            }
            return syncResults;
        });
    }
    /**
     * Clear all items from cart
     * Useful for post-checkout cleanup
     */
    static async clearCart(userId) {
        const cart = await prisma_1.default.cart.findUnique({
            where: { userId },
        });
        if (!cart) {
            return { deleted: 0 };
        }
        const result = await prisma_1.default.cartItem.deleteMany({
            where: { cartId: cart.id },
        });
        return { deleted: result.count };
    }
    /**
     * Clear cart items for specific store
     * Used after checkout for a specific store
     */
    static async clearCartByStore(userId, storeId) {
        const cart = await prisma_1.default.cart.findUnique({
            where: { userId },
        });
        if (!cart) {
            return { deleted: 0 };
        }
        // Get item IDs that belong to this store
        const itemsToDelete = await prisma_1.default.cartItem.findMany({
            where: {
                cartId: cart.id,
                product: {
                    storeId: storeId,
                },
            },
            select: { id: true },
        });
        // Delete those items
        const result = await prisma_1.default.cartItem.deleteMany({
            where: {
                id: {
                    in: itemsToDelete.map((item) => item.id),
                },
            },
        });
        return { deleted: result.count };
    }
    /**
     * Get cart items count by store
     * Useful for displaying cart badge on frontend
     */
    static async getCartCountByStore(userId, storeId) {
        const cart = await prisma_1.default.cart.findUnique({
            where: { userId },
        });
        if (!cart) {
            return 0;
        }
        const count = await prisma_1.default.cartItem.count({
            where: {
                cartId: cart.id,
                product: {
                    storeId: storeId,
                },
            },
        });
        return count;
    }
}
exports.CartService = CartService;
