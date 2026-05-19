// src/utils/prisma.ts
import { PrismaClient } from "@prisma/client";

/**
 * Prisma Singleton Pattern
 * Prevents "Too many Prisma Client instances" error in development.
 *
 * Tenant isolation: use injectStoreId(args, storeId) helper to scope any
 * Prisma query to a specific storeId, then pass the modified args to
 * the standard prisma client.
 */

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

const prisma =
  global.prisma ||
  new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
    log:
      process.env.NODE_ENV === "development"
        ? ["error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  global.prisma = prisma;
}

/**
 * Inject storeId into a Prisma query args object.
 * Returns a new args object with storeId merged into:
 *   - `where`   (for findMany/findFirst/findUnique/count/update/delete/aggregate/groupBy)
 *   - `data`    (for create — single object)
 *   - `data[]`  (for createMany — array)
 *
 * Usage:
 *   const where = injectStoreId({ category: "Laptop" }, "store_123");
 *   // → { category: "Laptop", storeId: "store_123" }
 */
export function injectStoreId<T extends Record<string, any>>(
  args: T,
  storeId: string,
): T {
  if (args == null) return args;

  // Read / update / delete / count / aggregate / groupBy → inject into `where`
  if ("where" in args) {
    return { ...args, where: { ...(args.where ?? {}), storeId } };
  }

  // create → inject into `data`
  if ("data" in args && !Array.isArray(args.data)) {
    return { ...args, data: { ...args.data, storeId } };
  }

  // createMany → inject storeId into each item of `data[]`
  if ("data" in args && Array.isArray(args.data)) {
    return { ...args, data: args.data.map((item: any) => ({ ...item, storeId })) };
  }

  return args;
}

export default prisma;
