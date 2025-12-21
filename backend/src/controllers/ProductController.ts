// src/controllers/ProductController.ts
import { Request, Response } from "express";
import { catchAsync } from "../utils/catchAsync";
import ProductService from "../services/ProductService";
import { ChatbotSyncService } from "../services/ChatbotSyncService";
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
      console.warn("⚠️ Duplicate storeId detected, using first value");
      storeId = storeId[0];
    }

    console.log("🔍 Controller: Fetching products", {
      storeId,
      search,
      type,
      brand,
    });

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

    console.log("📝 Controller: Creating product", { storeId, name, price });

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
      oldPrice: oldPrice ? Number(oldPrice) : undefined,
      // JSONB fields
      attributes: req.body.attributes,
      variants: req.body.variants,
    });

    // 🔄 Trigger chatbot sync (async, không chờ)
    ChatbotSyncService.syncProducts(String(storeId), 'create').catch(err =>
      console.error('Chatbot sync error:', err)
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

    console.log("📝 Controller: Updating product", id);

    const updatedProduct = await ProductService.updateProduct(Number(id), {
      productName: name,
      price: price ? Number(price) : undefined,
      quantity: quantity !== undefined ? Number(quantity) : undefined,
      category,
      description,
      imageUrl,
      sku,
      oldPrice: oldPrice !== undefined ? Number(oldPrice) : undefined,
      // JSONB fields
      attributes: req.body.attributes,
      variants: req.body.variants,
    });

    // 🔄 Trigger chatbot sync if storeId available
    if (updatedProduct.storeId) {
      ChatbotSyncService.syncProducts(updatedProduct.storeId, 'update').catch(err =>
        console.error('Chatbot sync error:', err)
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

    console.log("🗑️ Controller: Deleting product", id);

    const result = await ProductService.deleteProduct(Number(id));

    res.json(result);
  });

  /**
   * POST /api/products/sync
   * Sync product stock status
   */
  syncProducts = catchAsync(async (req: Request, res: Response) => {
    console.log("🔄 Controller: Syncing product stock status");

    const products = await ProductService.getProducts({ storeId: "" });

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
      count: updatedCount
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

    console.log("📥 Controller: Fetching products by IDs", idArray);

    // For now, fetch one by one (can be optimized later)
    const products = await Promise.all(
      idArray.map((id) => ProductService.getProductById(id).catch(() => null))
    );

    const validProducts = products.filter((p: any) => p !== null);

    res.json(validProducts);
  });
}

export default new ProductController();
