// src/services/ProductService.ts
import prisma from "../utils/prisma";
import { AppError } from "../middlewares/errorHandler";
import VectorSyncService from "./VectorSyncService"; // ← NEW: Import Vector Sync

interface ProductFilters {
  storeId: string;
  search?: string;
  type?: string;
  brand?: string;
  page?: number;
  limit?: number;
}

interface CreateProductData {
  storeId: string;
  productName: string;
  price: number;
  quantity: number;
  category?: string;
  description?: string;
  imageUrl?: string;
  imageUrls?: string[];
  sku?: string;
  oldPrice?: number;
  stockStatus?: "IN_STOCK" | "OUT_OF_STOCK" | "PRE_ORDER";
  brand?: string;
  discount?: number;
  // JSONB fields
  attributes?: Record<string, any>;
  variants?: any[];
  // Metadata
  order?: number;
  ratingRate?: number;
  ratingCount?: number;
  link?: string;
}

export class ProductService {
  /**
   * Get products with filters
   */
  async getProducts(filters: ProductFilters) {
    const { storeId, search, type, brand } = filters;

    console.log("🔍 Service: Fetching products with filters:", filters);

    // Build where clause
    const andConditions: any[] = [{ storeId }];

    // Search filter
    if (search && search.trim()) {
      andConditions.push({
        OR: [
          { productName: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
          { category: { contains: search, mode: "insensitive" } },
          { sku: { contains: search, mode: "insensitive" } },
        ],
      });
    }

    // Type/Category filter
    if (type && type.trim()) {
      andConditions.push({
        category: { equals: type, mode: "insensitive" },
      });
    }

    // Brand filter - note: brand is now stored in attributes JSONB field
    // This is a placeholder for future JSONB query implementation
    if (brand && brand.trim()) {
      console.log(
        "⚠️ Brand filter needs JSONB query support - feature pending"
      );
    }

    const where = andConditions.length > 0 ? { AND: andConditions } : {};

    console.log("📋 Prisma WHERE:", JSON.stringify(where, null, 2));

    const products = await prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    console.log(`✅ Found ${products.length} products for storeId: ${storeId}`);

    // Debug: Check if attributes and variants are returned
    if (products.length > 0) {
      console.log("🔍 Sample product attributes:", products[0].attributes);
      console.log("🔍 Sample product variants:", products[0].variants);
    }

    return products;
  }

  /**
   * Get product by ID
   */
  async getProductById(id: number) {
    console.log("📥 Service: Fetching product with ID:", id);

    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      console.warn("⚠️ Product not found for ID:", id);
      throw new AppError("Product not found", 404);
    }

    console.log("✅ Product found:", product.productName);
    return product;
  }

  /**
   * Create new product
   */
  async createProduct(data: CreateProductData) {
    console.log("📝 Service: Creating product:", data.productName);

    // Validate storeId exists
    const store = await prisma.store.findUnique({
      where: { id: data.storeId },
    });

    if (!store) {
      throw new AppError("Store not found", 404);
    }

    // Build attributes object for extra fields
    const attributes: any = {};
    if (data.brand) attributes.brand = data.brand;
    if (data.discount) attributes.discount = String(data.discount);

    const product = await prisma.product.create({
      data: {
        storeId: data.storeId,
        productName: data.productName,
        price: data.price,
        quantity: data.quantity,
        category: data.category,
        description: data.description,
        imageUrl: data.imageUrl || "https://via.placeholder.com/300",
        imageUrls: data.imageUrls || [],
        sku: data.sku || `SKU-${Date.now()}`,
        oldPrice: data.oldPrice,
        stockStatus:
          data.stockStatus || (data.quantity > 0 ? "IN_STOCK" : "OUT_OF_STOCK"),
        // JSONB fields
        attributes: data.attributes || undefined,
        variants: data.variants || undefined,
        // Metadata fields
        order: data.order,
        ratingRate: data.ratingRate,
        ratingCount: data.ratingCount,
        link: data.link,
      },
    });

    console.log("✅ Product created:", product.id);

    // 🔥 NEW: Real-time Vector DB Sync
    // Sync to chatbot vector database immediately after creation
    // This runs in background - doesn't block the response
    VectorSyncService.syncProductToVectorDB(product).catch((error) => {
      console.error("Vector sync failed but product was created:", error);
    });

    return product;
  }

  /**
   * Update product
   */
  async updateProduct(id: number, data: Partial<CreateProductData>) {
    console.log("📝 Service: Updating product:", id);

    // Check if product exists
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError("Product not found", 404);
    }

    const updateData: any = {};

    // Basic fields
    if (data.productName !== undefined)
      updateData.productName = data.productName;
    if (data.price !== undefined) updateData.price = data.price;
    if (data.quantity !== undefined) {
      updateData.quantity = data.quantity;
      // Auto-update stock status based on quantity
      updateData.stockStatus = data.quantity > 0 ? "IN_STOCK" : "OUT_OF_STOCK";
    }
    if (data.stockStatus !== undefined)
      updateData.stockStatus = data.stockStatus;
    if (data.category !== undefined) updateData.category = data.category;
    if (data.description !== undefined)
      updateData.description = data.description;
    if (data.imageUrl !== undefined) updateData.imageUrl = data.imageUrl;
    if (data.imageUrls !== undefined) updateData.imageUrls = data.imageUrls;
    if (data.sku !== undefined) updateData.sku = data.sku;
    if (data.oldPrice !== undefined) updateData.oldPrice = data.oldPrice;

    // JSONB fields
    if (data.attributes !== undefined) updateData.attributes = data.attributes;
    if (data.variants !== undefined) updateData.variants = data.variants;

    // Metadata fields
    if (data.order !== undefined) updateData.order = data.order;
    if (data.ratingRate !== undefined) updateData.ratingRate = data.ratingRate;
    if (data.ratingCount !== undefined)
      updateData.ratingCount = data.ratingCount;
    if (data.link !== undefined) updateData.link = data.link;

    const product = await prisma.product.update({
      where: { id },
      data: updateData,
    });

    console.log("✅ Product updated:", product.id);

    // 🔥 NEW: Real-time Vector DB Sync
    // Sync updated product to chatbot vector database
    VectorSyncService.syncProductToVectorDB(product).catch((error) => {
      console.error("Vector sync failed but product was updated:", error);
    });

    return product;
  }

  /**
   * Delete product
   */
  async deleteProduct(id: number) {
    console.log("🗑️ Service: Deleting product:", id);

    // Check if product exists
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError("Product not found", 404);
    }

    // 🔥 NEW: Remove from Vector DB before deleting from database
    // Delete from chatbot vector database first (fire and forget)
    VectorSyncService.deleteProductFromVectorDB(
      existing.storeId,
      existing.id
    ).catch((error) => {
      console.error(
        "Vector deletion failed but proceeding with DB deletion:",
        error
      );
    });

    await prisma.product.delete({ where: { id } });

    console.log("✅ Product deleted:", id);
    return { message: "Product deleted successfully" };
  }
}

export default new ProductService();
