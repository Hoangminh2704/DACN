// src/utils/prisma.ts
import { PrismaClient } from "@prisma/client";

/**
 * Prisma Singleton Pattern
 * Prevents "Too many Prisma Client instances" error in development
 */

declare global {
  var prisma: PrismaClient | undefined;
}

const prisma =
  global.prisma ||
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  global.prisma = prisma;
}

export default prisma;
