-- Add new banner fields to Store table
ALTER TABLE "Store" 
  ADD COLUMN IF NOT EXISTS "categoryBanners" JSONB DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS "verticalBanner" JSONB,
  ADD COLUMN IF NOT EXISTS "horizontalBanner" JSONB;
