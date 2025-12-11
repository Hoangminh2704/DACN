// src/controllers/StoreController.ts
import { Request, Response } from "express";
import { catchAsync } from "../utils/catchAsync";
import StoreService from "../services/StoreService";

export class StoreController {
  /**
   * GET /api/store/:slug
   * Get store information by slug
   */
  getStoreBySlug = catchAsync(async (req: Request, res: Response) => {
    const { slug } = req.params;

    const store = await StoreService.getStoreBySlug(slug);

    // Return simple response (for backward compatibility with Frontend)
    res.json(store);
  });

  /**
   * PUT /api/store/:idOrSlug
   * Update store appearance (with file upload)
   */
  updateStore = catchAsync(async (req: Request, res: Response) => {
    const { idOrSlug } = req.params;
    const { name, description } = req.body;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    // Prepare update data
    const updateData: any = { name, description };

    // Handle logo upload
    if (files?.logo && files.logo[0]) {
      const logoFile = files.logo[0];
      updateData.logoUrl = `/uploads/stores/${logoFile.filename}`;
      console.log("📷 Logo uploaded:", updateData.logoUrl);
    }

    // Handle banner upload
    if (files?.banner && files.banner[0]) {
      const bannerFile = files.banner[0];
      updateData.bannerUrl = `/uploads/stores/${bannerFile.filename}`;
      console.log("🖼️ Banner uploaded:", updateData.bannerUrl);
    }

    const updatedStore = await StoreService.updateStore(idOrSlug, updateData);

    // Return simple response (for backward compatibility)
    res.json(updatedStore);
  });
}

export default new StoreController();
