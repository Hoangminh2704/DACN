// scripts/cleanup-invalid-urls.ts
// Script to clean invalid URLs from heroBanners in database

import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const prisma = new PrismaClient();

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey =
  process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);
const bucketName = "store-assets";

/**
 * Check if a file exists in Supabase Storage
 */
async function fileExists(fileUrl: string): Promise<boolean> {
  try {
    const urlParts = fileUrl.split("/");
    const bucketIndex = urlParts.findIndex((part) => part === bucketName);

    if (bucketIndex === -1) {
      console.error(`❌ Invalid URL format: ${fileUrl}`);
      return false;
    }

    const filePath = urlParts.slice(bucketIndex + 1).join("/");
    const folderPath = filePath.substring(0, filePath.lastIndexOf("/"));
    const fileName = filePath.substring(filePath.lastIndexOf("/") + 1);

    // List files in folder and check if our file exists
    const { data, error } = await supabase.storage
      .from(bucketName)
      .list(folderPath, {
        search: fileName,
      });

    if (error) {
      console.error(`❌ Error checking file: ${error.message}`);
      return false;
    }

    return data && data.length > 0;
  } catch (error) {
    console.error("❌ File check error:", error);
    return false;
  }
}

async function cleanupInvalidUrls() {
  console.log("🧹 Starting cleanup of invalid URLs in database...\n");

  try {
    // Get all stores
    const stores = await prisma.store.findMany({
      select: {
        id: true,
        name: true,
        heroBanners: true,
      },
    });

    console.log(`📊 Found ${stores.length} stores\n`);

    for (const store of stores) {
      if (!store.heroBanners || store.heroBanners.length === 0) {
        console.log(
          `⏭️  Store "${store.name}" has no hero banners, skipping...`
        );
        continue;
      }

      console.log(`\n🔍 Checking store: ${store.name}`);
      console.log(`   Current heroBanners: ${store.heroBanners.length} URLs`);

      const validUrls: string[] = [];
      const invalidUrls: string[] = [];

      for (const url of store.heroBanners) {
        const exists = await fileExists(url);
        if (exists) {
          validUrls.push(url);
          console.log(`   ✅ Valid: ${url}`);
        } else {
          invalidUrls.push(url);
          console.log(`   ❌ Invalid (file not found): ${url}`);
        }
      }

      if (invalidUrls.length > 0) {
        console.log(`\n   🗑️  Removing ${invalidUrls.length} invalid URLs...`);

        await prisma.store.update({
          where: { id: store.id },
          data: { heroBanners: validUrls },
        });

        console.log(`   ✅ Updated! New count: ${validUrls.length} URLs`);
      } else {
        console.log(`   ✅ All URLs are valid, no cleanup needed`);
      }
    }

    console.log("\n✅ Cleanup completed!");
  } catch (error) {
    console.error("❌ Error during cleanup:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
cleanupInvalidUrls()
  .then(() => {
    console.log("\n✅ Script finished successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Script failed:", error);
    process.exit(1);
  });
