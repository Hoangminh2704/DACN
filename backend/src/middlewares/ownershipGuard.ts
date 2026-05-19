// src/middlewares/ownershipGuard.ts
import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "./authMiddleware";
import prisma from "../utils/prisma";

/**
 * Ownership guard middleware factory.
 *
 * Verifies that the authenticated user owns the store identified by
 * `storeId` (from req.params or req.body) before allowing the request
 * to proceed.  Used to protect create/update/delete operations on
 * tenant resources (products, categories, policies, orders).
 *
 * Usage:
 *   router.post("/", authenticate, ownershipGuard(), Controller.method);
 *   router.put("/:id", authenticate, ownershipGuard(), Controller.method);
 *
 * The middleware extracts storeId from, in order of priority:
 *   1. req.params.storeId
 *   2. req.body.storeId
 *   3. req.query.storeId
 */
export const ownershipGuard = () => {
  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const userId = req.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        error: "Authentication required",
      });
      return;
    }

    const storeId =
      (req.params as any).storeId ||
      (req.body as any).storeId ||
      (req.query as any).storeId;

    if (!storeId) {
      res.status(400).json({
        success: false,
        error: "Missing storeId — cannot verify ownership",
      });
      return;
    }

    try {
      const store = await prisma.store.findUnique({
        where: { id: storeId },
        select: { id: true, ownerId: true },
      });

      if (!store) {
        res.status(404).json({
          success: false,
          error: "Store not found",
        });
        return;
      }

      if (store.ownerId !== userId) {
        res.status(403).json({
          success: false,
          error: "Forbidden — you do not own this store",
        });
        return;
      }

      // Attach verified storeId to request for downstream use
      (req as any).verifiedStoreId = storeId;
      next();
    } catch (err) {
      console.error("ownershipGuard error:", err);
      res.status(500).json({
        success: false,
        error: "Internal server error during ownership verification",
      });
    }
  };
};

/**
 * Convenience middleware that combines authenticate + ownershipGuard.
 * Use for any write operation that needs both auth and ownership.
 *
 * Usage:
 *   router.post("/", requireStoreOwner, Controller.method);
 */
export const requireStoreOwner = [
  (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    // Inline authenticate check
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({ success: false, error: "Authentication required" });
      return;
    }
    try {
      const token = authHeader.substring(7);
      const decoded = JSON.parse(Buffer.from(token, "base64").toString("utf-8"));
      req.userId = decoded.userId;
      req.userRole = decoded.role;
      next();
    } catch {
      res.status(401).json({ success: false, error: "Invalid or expired token" });
    }
  },
  ownershipGuard(),
];
