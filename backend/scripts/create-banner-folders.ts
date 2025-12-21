/**
 * Script to create banner folder structure in Supabase Storage
 * Run: npx ts-node scripts/create-banner-folders.ts
 */

import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as path from "path";

// Load environment variables
dotenv.config({ path: path.join(__dirname, "../.env") });

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const bucketName = "store-assets";

const supabase = createClient(supabaseUrl, supabaseKey);

async function createFolderStructure() {
  console.log("🚀 Creating banner folder structure in Supabase Storage...");
  console.log("📦 Bucket:", bucketName);

  const folders = [
    "banners/categories",
    "banners/vertical",
    "banners/horizontal",
  ];

  for (const folder of folders) {
    try {
      // Create a dummy file to ensure folder exists
      const dummyPath = `${folder}/.placeholder`;

      const { data, error } = await supabase.storage
        .from(bucketName)
        .upload(dummyPath, new Blob([""], { type: "text/plain" }), {
          cacheControl: "3600",
          upsert: true,
        });

      if (error) {
        console.warn(`⚠️  ${folder}:`, error.message);
      } else {
        console.log(`✅ Created: ${folder}/`);
      }
    } catch (err) {
      console.error(`❌ Error creating ${folder}:`, err);
    }
  }

  console.log("\n✨ Folder structure setup complete!");
  console.log("\nFolder Structure:");
  console.log("store-assets/");
  console.log("├── banners/");
  console.log("│   ├── categories/  (for Banner.tsx - multiple small banners)");
  console.log("│   ├── vertical/    (for Product.tsx - sidebar banner)");
  console.log("│   └── horizontal/  (for Role.tsx - service items, text only)");
  console.log("├── slides/          (existing - hero banners)");
  console.log("├── logos/           (existing)");
  console.log("└── favicons/        (existing)");
}

createFolderStructure()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
