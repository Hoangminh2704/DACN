-- Add marketplaceCardBanner field to Store table
ALTER TABLE "Store" ADD COLUMN IF NOT EXISTS "marketplaceCardBanner" TEXT;
