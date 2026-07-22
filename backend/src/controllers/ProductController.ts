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
      // Fetch fresh product data from DB (same pattern as getProductsByIds controller)
      const dbProducts = await Promise.all(
        productIds.map((pid: number) =>
          ProductService.getProductById(pid).catch(() => null),
        ),
      );
      const ordered = productIds
        .map((pid: number) => dbProducts.find((p: any) => p?.id === pid))
        .filter(Boolean);

      return res.json(ordered);
    }

    // 3. Fallback: same category products from DB
    try {
      const current = await ProductService.getProductById(productId);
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
   * GET /api/products/:id
   * Get product by ID
   */
  getProductById = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;

    const product = await ProductService.getProductById(Number(id));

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
   * Update product
   */
  updateProduct = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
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

    const updatedProduct = await ProductService.updateProduct(Number(id), {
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

    // 🔄 Trigger chatbot sync if storeId available
    if (updatedProduct.storeId) {
      ChatbotSyncService.syncProducts(updatedProduct.storeId, "update").catch(
        (err) => console.error("Chatbot sync error:", err),
      );
    }

    res.json(updatedProduct);
  });

  /**
   * DELETE /api/products/:id
   * Delete product
   */
  deleteProduct = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;

    const result = await ProductService.deleteProduct(Number(id));

    res.json(result);
  });

  /**
   * POST /api/products/sync
   * Sync product stock status
   */
  syncProducts = catchAsync(async (req: Request, res: Response) => {
    const products = await prisma.product.findMany();

    // Update stock status based on quantity using service layer
    const updates = products.map(async (product: any) => {
      const newStatus = product.quantity > 0 ? "IN_STOCK" : "OUT_OF_STOCK";

      // Only update if stock status changed
      if (product.stockStatus !== newStatus) {
        await ProductService.updateProduct(product.id, {
          stockStatus: newStatus,
        });
        return true;
      }
      return false;
    });

    const results = await Promise.all(updates);
    const updatedCount = results.filter(Boolean).length;

    res.json({
      message: "Stock status synchronized",
      count: updatedCount,
    });
  });

  /**
   * GET /api/products/by-ids
   * Get products by IDs
   */
  getProductsByIds = catchAsync(async (req: Request, res: Response) => {
    const { ids } = req.query;

    if (!ids) {
      return res.status(400).json({ error: "Missing required parameter: ids" });
    }

    const idArray = Array.isArray(ids)
      ? ids.map((id) => Number(id))
      : String(ids)
          .split(",")
          .map((id) => Number(id.trim()));

    // fetch one by one to handle not found case gracefully
    const products = await Promise.all(
      idArray.map((id) => ProductService.getProductById(id).catch(() => null)),
    );

    const validProducts = products.filter((p: any) => p !== null);

    res.json(validProducts);
  });
}

export default new ProductController();
