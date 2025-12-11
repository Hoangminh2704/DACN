// src/services/ProductService.ts
import prisma from "../utils/prisma";
import { AppError } from "../middlewares/errorHandler";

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
  name: string;
  price: number;
  quantity: number;
  category?: string;
  description?: string;
  imageUrl?: string;
  brand?: string;
  sku?: string;
  oldPrice?: number;
  discount?: number;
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
          { brand: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
          { category: { contains: search, mode: "insensitive" } },
        ],
      });
    }

    // Type/Category filter
    if (type && type.trim()) {
      andConditions.push({
        OR: [
          { productType: { equals: type, mode: "insensitive" } },
          { category: { equals: type, mode: "insensitive" } },
        ],
      });
    }

    // Brand filter
    if (brand && brand.trim()) {
      andConditions.push({
        brand: { equals: brand, mode: "insensitive" },
      });
    }

    const where = andConditions.length > 0 ? { AND: andConditions } : {};

    console.log("📋 Prisma WHERE:", JSON.stringify(where, null, 2));

    const products = await prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    console.log(`✅ Found ${products.length} products for storeId: ${storeId}`);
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
    console.log("📝 Service: Creating product:", data.name);

    // Validate storeId exists
    const store = await prisma.store.findUnique({
      where: { id: data.storeId },
    });

    if (!store) {
      throw new AppError("Store not found", 404);
    }

    const product = await prisma.product.create({
      data: {
        storeId: data.storeId,
        productName: data.name,
        price: data.price,
        quantity: data.quantity,
        category: data.category,
        description: data.description,
        imageUrl: data.imageUrl || "https://via.placeholder.com/300",
        brand: data.brand,
        sku: data.sku || `SKU-${Date.now()}`,
        oldPrice: data.oldPrice,
        discount: data.discount ? String(data.discount) : null,
        stockStatus: data.quantity > 0 ? "IN_STOCK" : "OUT_OF_STOCK",
        state: data.quantity > 0 ? "available" : "sold",
      },
    });

    console.log("✅ Product created:", product.id);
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
    if (data.name !== undefined) updateData.productName = data.name;
    if (data.price !== undefined) updateData.price = data.price;
    if (data.quantity !== undefined) {
      updateData.quantity = data.quantity;
      updateData.stockStatus = data.quantity > 0 ? "IN_STOCK" : "OUT_OF_STOCK";
      updateData.state = data.quantity > 0 ? "available" : "sold";
    }
    if (data.category !== undefined) updateData.category = data.category;
    if (data.description !== undefined)
      updateData.description = data.description;
    if (data.imageUrl !== undefined) updateData.imageUrl = data.imageUrl;
    if (data.brand !== undefined) updateData.brand = data.brand;
    if (data.sku !== undefined) updateData.sku = data.sku;
    if (data.oldPrice !== undefined) updateData.oldPrice = data.oldPrice;
    if (data.discount !== undefined)
      updateData.discount = data.discount ? String(data.discount) : null;

    const product = await prisma.product.update({
      where: { id },
      data: updateData,
    });

    console.log("✅ Product updated:", product.id);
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

    await prisma.product.delete({ where: { id } });

    console.log("✅ Product deleted:", id);
    return { message: "Product deleted successfully" };
  }
}

export default new ProductService();
