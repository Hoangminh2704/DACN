// src/services/ProductService.ts
import prisma from "../utils/prisma";
import { AppError } from "../middlewares/errorHandler";
import QdrantVectorService from "./QdrantVectorService"; // Qdrant Vector Sync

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
  discountPrice?: number;
  stockStatus?: "IN_STOCK" | "OUT_OF_STOCK" | "PRE_ORDER";
  brand?: string;
  oldPrice?: number;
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
  private readonly MAX_LIMIT = 100;
  private readonly DEFAULT_NON_PAGINATED_LIMIT = 200;

  /**
   * Get products with filters
   */
  async getProducts(filters: ProductFilters) {
    const { storeId, search, type, brand, page, limit } = filters;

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

    const where = andConditions.length > 0 ? { AND: andConditions } : {};

    const normalizedPage =
      Number.isFinite(page) && (page ?? 0) > 0 ? Math.floor(page as number) : undefined;
    const normalizedLimit =
      Number.isFinite(limit) && (limit ?? 0) > 0
        ? Math.min(Math.floor(limit as number), this.MAX_LIMIT)
        : undefined;

    const shouldPaginate =
      Number.isFinite(normalizedPage) && Number.isFinite(normalizedLimit);
    const skip = shouldPaginate
      ? ((normalizedPage as number) - 1) * (normalizedLimit as number)
      : undefined;
    const take = shouldPaginate
      ? (normalizedLimit as number)
      : normalizedLimit ?? this.DEFAULT_NON_PAGINATED_LIMIT;

    if (shouldPaginate) {
      const [total, products] = await Promise.all([
        prisma.product.count({ where }),
        prisma.product.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take,
        }),
      ]);

      return {
        products,
        total,
        page: normalizedPage as number,
        limit: normalizedLimit as number,
        totalPages: Math.max(1, Math.ceil(total / (normalizedLimit as number))),
      };
    }

    return prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take,
    });
  }

  /**
   * Get product by ID
   */
  async getProductById(id: number) {
    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new AppError("Product not found", 404);
    }

    return product;
  }

  /**
   * Create new product
   */
  async createProduct(data: CreateProductData) {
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
    if (data.oldPrice) attributes.oldPrice = String(data.oldPrice);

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

    // Sync to Qdrant immediately after creation (non-blocking)
    void QdrantVectorService.syncProductToVectorDB(product);

    return product;
  }

  /**
   * Update product
   */
  async updateProduct(id: number, data: Partial<CreateProductData>) {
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

    void QdrantVectorService.syncProductToVectorDB(product);

    return product;
  }

  /**
   * Delete product
   */
  async deleteProduct(id: number) {
    // Check if product exists
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError("Product not found", 404);
    }

    void QdrantVectorService.deleteProductFromVectorDB(existing.id);

    await prisma.product.delete({ where: { id } });

    return { message: "Product deleted successfully" };
  }
}

export default new ProductService();

