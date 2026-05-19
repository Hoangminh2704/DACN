// src/services/ProductService.ts
import { AppError } from "../middlewares/errorHandler";
import QdrantVectorService from "./QdrantVectorService";
import prisma, { injectStoreId } from "../utils/prisma";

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
  discountPrice?: number;
  stockStatus?: "IN_STOCK" | "OUT_OF_STOCK" | "PRE_ORDER";
  brand?: string;
  discount?: number;
  attributes?: Record<string, any>;
  variants?: any[];
  order?: number;
  ratingRate?: number;
  ratingCount?: number;
  link?: string;
}

export class ProductService {
  private readonly MAX_LIMIT = 100;
  private readonly DEFAULT_NON_PAGINATED_LIMIT = 200;

  /**
   * Get products with filters — storeId is injected into every query.
   */
  async getProducts(filters: ProductFilters) {
    const { storeId, search, type, brand, page, limit } = filters;

    const andConditions: any[] = [];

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

    if (type && type.trim()) {
      andConditions.push({
        category: { equals: type, mode: "insensitive" },
      });
    }

    const where =
      andConditions.length > 0 ? { AND: andConditions, storeId } : { storeId };

    // Inject storeId into the findMany args
    const args = injectStoreId(
      { where, orderBy: { createdAt: "desc" } as any },
      storeId,
    );
    const products = await (prisma.product.findMany as any)(args);

    return products;
  }

  /**
   * Get product by ID — storeId is validated for tenant isolation.
   */
  async getProductById(id: number, storeId: string) {
    const args = injectStoreId({ where: { id } }, storeId);
    const product = await (prisma.product.findUnique as any)(args);

    if (!product) {
      throw new AppError("Product not found", 404);
    }
    return product;
  }

  /**
   * Create new product — storeId is injected into the data payload.
   */
  async createProduct(data: CreateProductData) {
    // Store existence check (system-level, no extension)
    const store = await prisma.store.findUnique({
      where: { id: data.storeId },
    });
    if (!store) {
      throw new AppError("Store not found", 404);
    }

    // Build attributes object
    const attributes: any = {};
    if (data.brand) attributes.brand = data.brand;
    if (data.oldPrice) attributes.oldPrice = String(data.oldPrice);

    const productData = {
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
      attributes: data.attributes || undefined,
      variants: data.variants || undefined,
      order: data.order,
      ratingRate: data.ratingRate,
      ratingCount: data.ratingCount,
      link: data.link,
    };

    // Inject storeId into create data
    const args = injectStoreId({ data: productData }, data.storeId);
    const product = await (prisma.product.create as any)(args);

    // Sync to Qdrant asynchronously (non-blocking)
    void QdrantVectorService.syncProductToVectorDB(product);

    return product;
  }

  /**
   * Update product — storeId is validated and injected.
   */
  async updateProduct(
    id: number,
    storeId: string,
    data: Partial<CreateProductData>,
  ) {
    // Validate product exists under this storeId
    const existing = await (prisma.product.findUnique as any)(
      injectStoreId({ where: { id } }, storeId),
    );
    if (!existing) {
      throw new AppError("Product not found", 404);
    }

    const updateData: any = {};

    if (data.productName !== undefined)
      updateData.productName = data.productName;
    if (data.price !== undefined) updateData.price = data.price;
    if (data.quantity !== undefined) {
      updateData.quantity = data.quantity;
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
    if (data.attributes !== undefined) updateData.attributes = data.attributes;
    if (data.variants !== undefined) updateData.variants = data.variants;
    if (data.order !== undefined) updateData.order = data.order;
    if (data.ratingRate !== undefined) updateData.ratingRate = data.ratingRate;
    if (data.ratingCount !== undefined)
      updateData.ratingCount = data.ratingCount;
    if (data.link !== undefined) updateData.link = data.link;

    const args = injectStoreId({ where: { id }, data: updateData }, storeId);
    const product = await (prisma.product.update as any)(args);

    // Sync to Qdrant asynchronously (non-blocking)
    void QdrantVectorService.syncProductToVectorDB(product);

    return product;
  }

  /**
   * Delete product — storeId is validated and injected.
   */
  async deleteProduct(id: number, storeId: string) {
    const existing = await (prisma.product.findUnique as any)(
      injectStoreId({ where: { id } }, storeId),
    );
    if (!existing) {
      throw new AppError("Product not found", 404);
    }

    // Delete from Qdrant asynchronously (non-blocking)
    void QdrantVectorService.deleteProductFromVectorDB(existing.id);

    await (prisma.product.delete as any)(
      injectStoreId({ where: { id } }, storeId),
    );

    return { message: "Product deleted successfully" };
  }
}

export default new ProductService();
