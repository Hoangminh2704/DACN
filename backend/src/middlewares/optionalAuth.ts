import { Request, Response, NextFunction } from "express";

/**
 * Optional authentication middleware
 * Tries to authenticate user, but doesn't fail if no token provided
 */
export const optionalAuthenticate = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.substring(7);

      if (token) {
        try {
          const decoded = JSON.parse(
            Buffer.from(token, "base64").toString("utf-8")
          );

          // Attach userId and role to request
          (req as any).userId = decoded.userId;
          (req as any).userRole = decoded.role;

        } catch (error) {
          console.error("ERROR: Optional auth: Invalid token"); 
        }
      }
    } else {
      console.log("No token provided, proceeding without authentication");}

    // Always proceed to next middleware
    next();
  } catch (error) {
    next();
  }
};
