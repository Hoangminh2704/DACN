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

export default router;
