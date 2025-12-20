-- ============================================
-- MIGRATION: Refactor Product to Hybrid EAV
-- ============================================

-- Step 1: Fix NULL productName values BEFORE making it NOT NULL
UPDATE "Product" 
SET "productName" = 'Unnamed Product ' || id::text 
WHERE "productName" IS NULL;

-- Step 2: Add new JSONB columns
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "attributes" JSONB;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "variants" JSONB;

-- Step 3: Migrate existing data to new structure (OPTIONAL - if you want to preserve old data)
-- Migrate color/size arrays to variants JSON
UPDATE "Product" 
SET "variants" = jsonb_build_array(
  jsonb_build_object(
    'sku', COALESCE("sku", 'SKU-' || id::text),
    'colors', "color",
    'sizes', "size",
    'stock', "quantity"
  )
)
WHERE "color" IS NOT NULL OR "size" IS NOT NULL;

-- Migrate specs/meta to attributes
UPDATE "Product"
SET "attributes" = COALESCE("specs", "meta", '{}'::jsonb)
WHERE "specs" IS NOT NULL OR "meta" IS NOT NULL;

-- Step 4: Make productName NOT NULL
ALTER TABLE "Product" ALTER COLUMN "productName" SET NOT NULL;

-- Step 5: Add UNIQUE constraint to sku
CREATE UNIQUE INDEX IF NOT EXISTS "Product_sku_key" ON "Product"("sku") WHERE "sku" IS NOT NULL;

-- Step 6: Drop old columns (CAREFUL - this deletes data!)
-- UNCOMMENT AFTER YOU VERIFY DATA MIGRATION IS CORRECT
-- ALTER TABLE "Product" DROP COLUMN IF EXISTS "productType";
-- ALTER TABLE "Product" DROP COLUMN IF EXISTS "brand";
-- ALTER TABLE "Product" DROP COLUMN IF EXISTS "color";
-- ALTER TABLE "Product" DROP COLUMN IF EXISTS "type";
-- ALTER TABLE "Product" DROP COLUMN IF EXISTS "size";
-- ALTER TABLE "Product" DROP COLUMN IF EXISTS "state";
-- ALTER TABLE "Product" DROP COLUMN IF EXISTS "discount";
-- ALTER TABLE "Product" DROP COLUMN IF EXISTS "versions";
-- ALTER TABLE "Product" DROP COLUMN IF EXISTS "meta";
-- ALTER TABLE "Product" DROP COLUMN IF EXISTS "specs";

-- Step 7: Add indexes for performance
CREATE INDEX IF NOT EXISTS "Product_storeId_idx" ON "Product"("storeId");
CREATE INDEX IF NOT EXISTS "Product_category_idx" ON "Product"("category");
CREATE INDEX IF NOT EXISTS "Product_stockStatus_idx" ON "Product"("stockStatus");

-- Step 8: Add GIN indexes for JSONB columns (PostgreSQL optimization)
CREATE INDEX IF NOT EXISTS "Product_attributes_idx" ON "Product" USING GIN ("attributes");
CREATE INDEX IF NOT EXISTS "Product_variants_idx" ON "Product" USING GIN ("variants");
