/**
 * Script to sync all existing products to Qdrant Vector DB
 * Run: npx ts-node src/scripts/sync-all-products.ts
 */

import "dotenv/config";
import prisma from "../utils/prisma";
import QdrantVectorService from "../services/QdrantVectorService";

async function syncAllProducts() {
  console.log("🚀 Starting bulk sync of all products to Qdrant...\n");

  try {
    // Initialize Qdrant collection
    await QdrantVectorService.initializeCollection();

    // Get all products from database
    const products = await prisma.product.findMany({
      orderBy: { createdAt: "desc" },
    });

    console.log(`📦 Found ${products.length} products in database\n`);

    if (products.length === 0) {
      console.log("No products to sync.");
      return;
    }

    // Group by store for reporting
    const storeGroups = products.reduce(
      (acc, p) => {
        acc[p.storeId] = acc[p.storeId] || [];
        acc[p.storeId].push(p);
        return acc;
      },
      {} as Record<string, typeof products>
    );

    console.log(
      `🏪 Products grouped by ${Object.keys(storeGroups).length} stores\n`
    );

    // Sync all products
    const result = await QdrantVectorService.syncAllProductsForStore(products);

    console.log("\n" + "=".repeat(50));
    console.log("📊 SYNC COMPLETE");
    console.log("=".repeat(50));
    console.log(`✅ Success: ${result.success}`);
    console.log(`❌ Failed: ${result.failed}`);
    console.log(`📦 Total: ${products.length}`);
  } catch (error) {
    console.error("❌ Sync failed:", error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the sync
syncAllProducts();
