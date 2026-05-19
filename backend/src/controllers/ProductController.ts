// src/controllers/ProductController.ts
import { Request, Response } from "express";
import { catchAsync } from "../utils/catchAsync";
import ProductService from "../services/ProductService";
import { ChatbotSyncService } from "../services/ChatbotSyncService";
import QdrantVectorService from "../services/QdrantVectorService";
import prisma from "../utils/prisma";

export class ProductController {
  /**
   * GET /api/products
   * Get products with filters (storeId, search, type, brand)
   */
  getProducts = catchAsync(async (req: Request, res: Response) => {
    let { storeId, search, type, brand, page, limit } = req.query;

    // Fix duplicate storeId issue (if Frontend sends array)
    if (Array.isArray(storeId)) {
      console.warn("Duplicate storeId detected, using first value");
      storeId = storeId[0];
    }

    // Validation: storeId is required
    if (!storeId) {
      return res.status(400).json({
        error: "Missing required parameter: storeId",
      });
    }

    const products = await ProductService.getProducts({
      storeId: String(storeId),
      search: search ? String(search) : undefined,
      type: type ? String(type) : undefined,
      brand: brand ? String(brand) : undefined,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });

    res.json(products);
  });

  /**
   * GET /api/products/recommend/:id?storeId=xxx
   * Get similar products using Qdrant Recommend API.
   * Multi-tenant: always filtered by storeId from query param.
   */
  getSimilarProducts = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { storeId } = req.query;

    if (!storeId || typeof storeId !== "string") {
      return res
        .status(400)
        .json({ error: "Missing required query param: storeId" });
    }

    const productId = Number(id);
    if (isNaN(productId)) {
      return res.status(400).json({ error: "Invalid product id" });
    }

    // 1. Fetch similar products from Qdrant
    const qdrantResults = await QdrantVectorService.getSimilarProducts(
      productId,
      storeId,
      4,
    );

    // 2. If Qdrant returned results, enrich with fresh DB data
    if (qdrantResults.length > 0) {
      const productIds = qdrantResults.map((r: any) => r.id).filter(Boolean);
      const dbProducts = await Promise.all(
        productIds.map((pid: number) =>
          ProductService.getProductById(pid, storeId).catch(() => null)
        )
      );
      const ordered = productIds
        .map((pid: number) => dbProducts.find((p: any) => p?.id === pid))
        .filter(Boolean);

      return res.json(ordered);
    }

    // 3. Fallback: same category products from DB
    try {
      const current = await ProductService.getProductById(productId, storeId);
      if (current?.category) {
        const allProducts = await ProductService.getProducts({
          storeId,
          type: current.category,
          limit: 10,
        });
        const fallback = (allProducts as any[])
          .filter((p: any) => p.id !== productId)
          .slice(0, 4);
        return res.json(fallback);
      }
    } catch (_) {
      // ignore fallback errors
    }

    res.json([]);
  });

  /**
   * GET /api/products/:id?storeId=xxx
   * Get product by ID (tenant-isolated)
   */
  getProductById = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { storeId } = req.query;

    if (!storeId || typeof storeId !== "string") {
      return res.status(400).json({ error: "Missing required query param: storeId" });
    }

    const product = await ProductService.getProductById(Number(id), storeId);

    res.json(product);
  });

  /**
   * POST /api/products
   * Create new product
   */
  createProduct = catchAsync(async (req: Request, res: Response) => {
    const {
      storeId,
      name,
      price,
      quantity,
      category,
      description,
      imageUrl,
      brand,
      sku,
      oldPrice,
      discount,
    } = req.body;

    // Validation
    if (!storeId) {
      return res.status(400).json({ error: "Missing required field: storeId" });
    }

    if (!name || name.trim() === "") {
      return res.status(400).json({ error: "Product name is required" });
    }

    if (!price || Number(price) <= 0) {
      return res.status(400).json({ error: "Valid price is required" });
    }

    const newProduct = await ProductService.createProduct({
      storeId: String(storeId),
      productName: name,
      price: Number(price),
      quantity: Number(quantity) || 0,
      category,
      description,
      imageUrl,
      sku,
      discountPrice: oldPrice ? Number(oldPrice) : undefined,
      // JSONB fields
      attributes: req.body.attributes,
      variants: req.body.variants,
    });

    // 🔄 Trigger chatbot sync (async, không chờ)
    ChatbotSyncService.syncProducts(String(storeId), "create").catch((err) =>
      console.error("Chatbot sync error:", err),
    );

    res.status(201).json(newProduct);
  });

  /**
   * PUT /api/products/:id
   * Update product (tenant-isolated via storeId in body)
   * Cross-object guard: product must belong to the verified storeId
   */
  updateProduct = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { storeId } = req.body;
    const {
      name,
      price,
      quantity,
      category,
      description,
      imageUrl,
      brand,
      sku,
      oldPrice,
      discount,
    } = req.body;

    if (!storeId) {
      return res.status(400).json({ error: "Missing required field: storeId" });
    }

    // Cross-object mutation guard: verify product belongs to this store
    const existing = await prisma.product.findUnique({
      where: { id: Number(id) },
      select: { id: true, storeId: true },
    });
    if (!existing) {
      return res.status(404).json({ error: "Product not found" });
    }
    if (existing.storeId !== storeId) {
      return res.status(403).json({
        error: "Forbidden — this product does not belong to your store",
      });
    }

    const updatedProduct = await ProductService.updateProduct(Number(id), storeId, {
      productName: name,
      price: price ? Number(price) : undefined,
      quantity: quantity !== undefined ? Number(quantity) : undefined,
      category,
      description,
      imageUrl,
      sku,
      // oldPrice: oldPrice !== undefined ? Number(oldPrice) : undefined,
      // JSONB fields
      attributes: req.body.attributes,
      variants: req.body.variants,
    });

    // Trigger chatbot sync
    ChatbotSyncService.syncProducts(storeId, 'update').catch(err =>
      console.error('Chatbot sync error:', err)
    );

    res.json(updatedProduct);
  });

  /**
   * DELETE /api/products/:id?storeId=xxx
   * Delete product (tenant-isolated)
   * Cross-object guard: product must belong to the verified storeId
   */
  deleteProduct = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { storeId } = req.query;

    if (!storeId || typeof storeId !== "string") {
      return res.status(400).json({ error: "Missing required query param: storeId" });
    }

    // Cross-object mutation guard
    const existing = await prisma.product.findUnique({
      where: { id: Number(id) },
      select: { id: true, storeId: true },
    });
    if (!existing) {
      return res.status(404).json({ error: "Product not found" });
    }
    if (existing.storeId !== storeId) {
      return res.status(403).json({
        error: "Forbidden — this product does not belong to your store",
      });
    }

    const result = await ProductService.deleteProduct(Number(id), storeId);

    res.json(result);
  });

  /**
   * POST /api/products/sync
   * Sync product stock status (admin only)
   */
  syncProducts = catchAsync(async (req: Request, res: Response) => {
    // Admin guard: only MERCHANT or ADMIN roles can trigger stock sync
    const userRole = (req as any).userRole;
    if (userRole !== "MERCHANT" && userRole !== "ADMIN") {
      return res.status(403).json({ error: "Forbidden — admin privileges required" });
    }

    const userId = (req as any).userId;

    // If MERCHANT (not ADMIN), restrict sync to their own stores
    let storeIds: string[] | undefined;
    if (userRole === "MERCHANT" && userId) {
      const stores = await prisma.store.findMany({
        where: { ownerId: userId },
        select: { id: true },
      });
      storeIds = stores.map(s => s.id);
      if (storeIds.length === 0) {
        return res.json({ message: "No stores owned — nothing to sync", count: 0 });
      }
    }

    const allProducts = await prisma.product.findMany({
      where: storeIds ? { storeId: { in: storeIds } } : undefined,
    });

    const updates = allProducts.map(async (product) => {
      const newStatus = product.quantity > 0 ? "IN_STOCK" : "OUT_OF_STOCK";
      if (product.stockStatus !== newStatus) {
        await ProductService.updateProduct(product.id, product.storeId, {
          stockStatus: newStatus,
        });
        return true;
      }
      return false;
    });

    const results = await Promise.all(updates);
    const updatedCount = results.filter(Boolean).length;

    res.json({ message: "Stock status synchronized", count: updatedCount });
  });

  /**
   * GET /api/products/by-ids?ids=1,2&storeId=xxx
   * Get products by IDs (tenant-isolated)
   */
  getProductsByIds = catchAsync(async (req: Request, res: Response) => {
    const { ids, storeId } = req.query;

    if (!ids) {
      return res.status(400).json({ error: "Missing required parameter: ids" });
    }
    if (!storeId || typeof storeId !== "string") {
      return res.status(400).json({ error: "Missing required query param: storeId" });
    }

    const idArray = Array.isArray(ids)
      ? ids.map((id) => Number(id))
      : String(ids)
          .split(",")
          .map((id) => Number(id.trim()));

    const products = await Promise.all(
      idArray.map((id) => ProductService.getProductById(id, storeId).catch(() => null))
    );

    const validProducts = products.filter((p: any) => p !== null);

    res.json(validProducts);
  });

  /**
   * POST /api/products/sync-vector
   * Sync all products (or store-specific products) into Qdrant Vector DB.
   * Calls OpenAI to generate embeddings for each product.
   *
   * Query params (all optional):
   *   storeId  — if provided, only sync products from this store
   *              if omitted, sync ALL products from ALL stores
   *
   * Auth: MERCHANT can only sync their own stores.
   *       ADMIN can sync all stores.
   */
  syncVector = catchAsync(async (req: Request, res: Response) => {
    const userRole = (req as any).userRole;
    const userId = (req as any).userId;
    const { storeId } = req.query as { storeId?: string };

    // Restrict MERCHANT to only their own stores
    let allowedStoreIds: string[] | undefined;
    if (userRole === "MERCHANT") {
      const stores = await prisma.store.findMany({
        where: { ownerId: userId },
        select: { id: true },
      });
      allowedStoreIds = stores.map((s) => s.id);
      if (allowedStoreIds.length === 0) {
        return res.status(403).json({ error: "You own no stores" });
      }
    }

    // Build where clause
    const whereClause: any = {};
    if (storeId) {
      // Specific store requested
      if (userRole === "MERCHANT" && !allowedStoreIds?.includes(storeId)) {
        return res.status(403).json({ error: "Forbidden — you do not own this store" });
      }
      whereClause.storeId = storeId;
    } else if (allowedStoreIds) {
      // MERCHANT with no storeId → sync all their stores
      whereClause.storeId = { in: allowedStoreIds };
    }
    // ADMIN with no storeId → no restriction, sync everything

    const products = await prisma.product.findMany({ where: whereClause });

    if (products.length === 0) {
      return res.json({ message: "No products to sync", success: 0, failed: 0 });
    }

    // Initialize Qdrant collection (creates if missing)
    await QdrantVectorService.initializeCollection();

    // Sync all products
    const { success, failed } = await QdrantVectorService.syncAllProductsForStore(products);

    res.json({
      message: "Vector sync completed",
      total: products.length,
      success,
      failed,
    });
  });
}

export default new ProductController();
