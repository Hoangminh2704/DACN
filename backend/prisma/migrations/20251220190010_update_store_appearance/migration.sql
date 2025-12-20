-- Add new appearance fields to Store table
ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "faviconUrl" TEXT;
ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "heroBanners" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "featuredBanner1" TEXT;
ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "featuredBanner2" TEXT;
ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "introCoverUrl" TEXT;
ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "introHeadline" TEXT;
ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "introContent" TEXT;

-- Migrate old bannerUrl to heroBanners array
UPDATE "Store" 
SET "heroBanners" = ARRAY["bannerUrl"]::TEXT[]
WHERE "bannerUrl" IS NOT NULL AND "bannerUrl" != '';

-- Drop old columns
ALTER TABLE "Store" DROP COLUMN IF EXISTS "bannerUrl";
ALTER TABLE "Store" DROP COLUMN IF EXISTS "banners";
