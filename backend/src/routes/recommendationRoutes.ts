import { Router, Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const router = Router();
const prisma = new PrismaClient();

// Public endpoint for chatbot backend to fetch user profile + order count
router.get("/profile/:userId", async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({ error: "userId is required" });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        gender: true,
        occupation: true,
        interests: true,
        isProfileCompleted: true,
        orders: {
          where: { status: { not: "CANCELLED" } },
          select: {
            id: true,
            items: {
              select: {
                productId: true,
                productName: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const orderCount = user.orders.length;

    const recentProductNames = user.orders
      .flatMap((o) => o.items.map((i) => i.productName))
      .filter(Boolean)
      .slice(0, 10); // last 10 product names

    return res.json({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      gender: user.gender,
      occupation: user.occupation || null,
      interests: user.interests || [],
      isProfileCompleted: user.isProfileCompleted || false,
      orderCount,
      recentProductNames,
    });
  } catch (error: any) {
    console.error(
      "[RecommendationRoutes] /profile/:userId error:",
      error.message,
    );
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
