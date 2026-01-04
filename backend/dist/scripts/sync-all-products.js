"use strict";
/**
 * Script to sync all existing products to Qdrant Vector DB
 * Run: npx ts-node src/scripts/sync-all-products.ts
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const prisma_1 = __importDefault(require("../utils/prisma"));
const QdrantVectorService_1 = __importDefault(require("../services/QdrantVectorService"));
async function syncAllProducts() {
    console.log("🚀 Starting bulk sync of all products to Qdrant...\n");
    try {
        // Initialize Qdrant collection
        await QdrantVectorService_1.default.initializeCollection();
        // Get all products from database
        const products = await prisma_1.default.product.findMany({
            orderBy: { createdAt: "desc" },
        });
        console.log(`📦 Found ${products.length} products in database\n`);
        if (products.length === 0) {
            console.log("No products to sync.");
            return;
        }
        // Group by store for reporting
        const storeGroups = products.reduce((acc, p) => {
            acc[p.storeId] = acc[p.storeId] || [];
            acc[p.storeId].push(p);
            return acc;
        }, {});
        console.log(`🏪 Products grouped by ${Object.keys(storeGroups).length} stores\n`);
        // Sync all products
        const result = await QdrantVectorService_1.default.syncAllProductsForStore(products);
        console.log("\n" + "=".repeat(50));
        console.log("📊 SYNC COMPLETE");
        console.log("=".repeat(50));
        console.log(`✅ Success: ${result.success}`);
        console.log(`❌ Failed: ${result.failed}`);
        console.log(`📦 Total: ${products.length}`);
    }
    catch (error) {
        console.error("❌ Sync failed:", error);
    }
    finally {
        await prisma_1.default.$disconnect();
    }
}
// Run the sync
syncAllProducts();
