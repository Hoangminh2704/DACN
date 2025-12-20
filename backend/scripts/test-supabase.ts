// Test script to verify Supabase Storage connection
// Run: npx ts-node scripts/test-supabase.ts

import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;

console.log("\n🧪 Testing Supabase Storage Connection...\n");

if (!supabaseUrl || !supabaseKey) {
  console.error("❌ ERROR: Missing Supabase credentials in .env");
  console.error("   Required variables:");
  console.error("   - SUPABASE_URL");
  console.error("   - SUPABASE_SERVICE_KEY or SUPABASE_ANON_KEY");
  console.error("\n   Please update backend/.env and try again.\n");
  process.exit(1);
}

console.log("✅ Supabase URL:", supabaseUrl);
console.log("✅ Supabase Key:", supabaseKey.substring(0, 20) + "...\n");

const supabase = createClient(supabaseUrl, supabaseKey);

async function testConnection() {
  try {
    console.log("📦 Checking buckets...");
    const { data: buckets, error } = await supabase.storage.listBuckets();

    if (error) {
      console.error("❌ Failed to list buckets:", error.message);
      process.exit(1);
    }

    console.log(`✅ Connected! Found ${buckets?.length || 0} buckets:\n`);

    if (buckets && buckets.length > 0) {
      buckets.forEach((bucket) => {
        console.log(
          `   - ${bucket.name} (${bucket.public ? "Public" : "Private"})`
        );
      });
    } else {
      console.log("   (No buckets found)");
    }

    // Check for store-assets bucket
    const storeAssetsBucket = buckets?.find((b) => b.name === "store-assets");

    console.log("\n📂 Checking store-assets bucket...");

    if (storeAssetsBucket) {
      console.log("✅ store-assets bucket exists!");
      console.log(
        `   Public: ${storeAssetsBucket.public ? "Yes ✅" : "No ❌ (Should be public!)"}`
      );

      if (!storeAssetsBucket.public) {
        console.warn("\n⚠️  WARNING: store-assets bucket should be PUBLIC");
        console.warn(
          "   Follow instructions in SUPABASE_STORAGE_SETUP.md to fix this.\n"
        );
      }
    } else {
      console.warn("⚠️  store-assets bucket NOT FOUND");
      console.warn("   You need to create it in Supabase Dashboard.");
      console.warn("   Follow instructions in SUPABASE_STORAGE_SETUP.md\n");
    }

    console.log("\n✅ TEST PASSED - Supabase connection works!\n");
    console.log("Next steps:");
    console.log("1. Create store-assets bucket (if not exists)");
    console.log("2. Make sure it's marked as Public");
    console.log(
      "3. Set up bucket policies (INSERT for authenticated, SELECT for public)"
    );
    console.log("4. Start the backend server: npm run dev\n");
  } catch (error) {
    console.error("❌ Test failed:", error);
    process.exit(1);
  }
}

testConnection();
