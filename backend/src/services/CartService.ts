import prisma from "../utils/prisma";

// ==========================================
// TYPES & INTERFACES
// ==========================================
interface AddToCartOptions {
  selectedColor?: string;
  selectedSize?: string;
}

interface CartItemData {
  productId: number;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
}

interface CartWithItems {
  id: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
  items: Array<{
    id: string;
    productId: number;
    quantity: number;
    selectedColor: string | null;
    selectedSize: string | null;
    product: {
      id: number;
      productName: string | null;
      price: number;
      imageUrl: string | null;
      quantity: number;
      storeId: string;
    };
  }>;
}

// ==========================================
// CART SERVICE - Business Logic Layer
// ==========================================
export class CartService {
  /**
   * Add item to cart or update quantity if exists
   * Validates stock availability before adding
   */
  static async addToCart(
    userId: string,
    productId: number,
    quantity: number,
    options?: AddToCartOptions
  ) {
    // 1. Validate product exists and check stock
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { quantity: true, productName: true, storeId: true },
    });

    if (!product) {
      throw new Error("Product not found");
    }

    if (product.quantity < quantity) {
      throw new Error(
        `Insufficient stock. Only ${product.quantity} items available`
      );
    }

    // 2. Get or create user's cart
    let cart = await prisma.cart.findUnique({
      where: { userId },
      include: { items: true },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId },
        include: { items: true },
      });
    }

    // 3. Check if item already exists with same options
    const selectedColor = options?.selectedColor ?? null;
    const selectedSize = options?.selectedSize ?? null;

    const existingItem = await prisma.cartItem.findFirst({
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
        throw new Error(
          `Cannot add ${quantity} more items. Stock limit: ${product.quantity}, current in cart: ${existingItem.quantity}`
        );
      }

      const updatedItem = await prisma.cartItem.update({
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
    } else {
      // Create new cart item
      const newItem = await prisma.cartItem.create({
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
  static async getCartByStore(
    userId: string,
    storeId: string
  ): Promise<CartWithItems | null> {
    const cart = await prisma.cart.findUnique({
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
  static async getFullCart(userId: string): Promise<CartWithItems | null> {
    const cart = await prisma.cart.findUnique({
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
   * Validates stock limit AND verifies item belongs to the requesting user (BOLA protection)
   */
  static async updateItemQuantity(itemId: string, quantity: number, userId: string) {
    if (quantity < 1) {
      throw new Error("Quantity must be at least 1");
    }

    // Get item with product info + cart to verify ownership
    const item = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: {
        cart: { select: { userId: true } },
        product: {
          select: { quantity: true, productName: true },
        },
      },
    });

    if (!item) {
      throw new Error("Cart item not found");
    }

    // BOLA protection: item must belong to the requesting user
    if (item.cart.userId !== userId) {
      throw new Error("Forbidden — this item does not belong to your cart");
    }

    // Validate stock
    if (quantity > item.product.quantity) {
      throw new Error(
        `Cannot set quantity to ${quantity}. Only ${item.product.quantity} items available`
      );
    }

    // Update quantity
    const updatedItem = await prisma.cartItem.update({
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
   * BOLA protection: item must belong to the requesting user
   */
  static async removeItem(itemId: string, userId: string) {
    // Verify item exists and belongs to this user
    const item = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: { select: { userId: true } } },
    });

    if (!item) {
      throw new Error("Cart item not found");
    }

    // BOLA protection
    if (item.cart.userId !== userId) {
      throw new Error("Forbidden — this item does not belong to your cart");
    }

    const deletedItem = await prisma.cartItem.delete({
      where: { id: itemId },
    });

    return deletedItem;
  }

  /**
   * Sync local storage cart to database
   * Merges items from localStorage into DB when user logs in
   */
  static async syncLocalCart(userId: string, localItems: CartItemData[]) {
    return await prisma.$transaction(async (tx: any) => {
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
        added: [] as any[],
        updated: [] as any[],
        failed: [] as { productId: number; reason: string }[],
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
          } else {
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
        } catch (error) {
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
  static async clearCart(userId: string) {
    const cart = await prisma.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      return { deleted: 0 };
    }

    const result = await prisma.cartItem.deleteMany({
      where: { cartId: cart.id },
    });

    return { deleted: result.count };
  }

  /**
   * Clear cart items for specific store
   * Used after checkout for a specific store
   */
  static async clearCartByStore(userId: string, storeId: string) {
    const cart = await prisma.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      return { deleted: 0 };
    }

    // Get item IDs that belong to this store
    const itemsToDelete = await prisma.cartItem.findMany({
      where: {
        cartId: cart.id,
        product: {
          storeId: storeId,
        },
      },
      select: { id: true },
    });

    // Delete those items
    const result = await prisma.cartItem.deleteMany({
      where: {
        id: {
          in: itemsToDelete.map((item: any) => item.id),
        },
      },
    });

    return { deleted: result.count };
  }

  /**
   * Get cart items count by store
   * Useful for displaying cart badge on frontend
   */
  static async getCartCountByStore(
    userId: string,
    storeId: string
  ): Promise<number> {
    const cart = await prisma.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      return 0;
    }

    const count = await prisma.cartItem.count({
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
