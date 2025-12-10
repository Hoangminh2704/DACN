import express from "express";
import { PrismaClient } from "@prisma/client";

const router = express.Router();
const prisma = new PrismaClient();

// API: Lấy thông tin Shop dựa theo Slug (đường dẫn)
// VD: GET /api/store/bk-smart-home
router.get("/:slug", async (req, res) => {
  try {
    const { slug } = req.params;

    console.log("📥 Received request for store slug:", slug);

    const store = await prisma.store.findUnique({
      where: { slug: slug },
      // Chỉ lấy thông tin cần thiết, không lộ thông tin nhạy cảm
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        bannerUrl: true,
        description: true,
      },
    });

    if (!store) {
      console.warn("⚠️ Store not found for slug:", slug);
      return res.status(404).json({ error: "Shop not found" });
    }

    console.log("✅ Store found:", store.name, "(ID:", store.id, ")");
    res.json(store);
  } catch (error) {
    // --- THÊM DÒNG NÀY ĐỂ DEBUG ---
    console.error("❌ BACKEND ERROR tại API Store:", error);
    console.error("Error details:", {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    // -----------------------------

    res.status(500).json({ error: "Internal Server Error" });
  }
});

// API: Cập nhật thông tin Store (Appearance)
// VD: PUT /api/store/:id
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, logoUrl, bannerUrl } = req.body;

    console.log("📝 Updating store:", id);
    console.log("📝 Update data:", { name, description, logoUrl, bannerUrl });

    // Validate store exists
    const existingStore = await prisma.store.findUnique({
      where: { id },
    });

    if (!existingStore) {
      console.warn("⚠️ Store not found for update:", id);
      return res.status(404).json({ error: "Store not found" });
    }

    // Prepare update data
    const updateData: any = {};

    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (logoUrl !== undefined) updateData.logoUrl = logoUrl;
    if (bannerUrl !== undefined) updateData.bannerUrl = bannerUrl;

    // Update store
    const updatedStore = await prisma.store.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        slug: true,
        logoUrl: true,
        bannerUrl: true,
        description: true,
      },
    });

    console.log("✅ Store updated successfully:", updatedStore.name);
    res.json(updatedStore);
  } catch (error) {
    console.error("❌ BACKEND ERROR updating store:", error);
    console.error("Error details:", {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });

    res.status(500).json({ error: "Internal Server Error" });
  }
});

export default router;
