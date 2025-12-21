-- Add new appearance fields to Store table
ALTER TABLE "Store" 
  ADD COLUMN IF NOT EXISTS "faviconUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "featuredBanner1" TEXT,
  ADD COLUMN IF NOT EXISTS "featuredBanner2" TEXT,
  ADD COLUMN IF NOT EXISTS "heroBanners" TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS "introContent" TEXT,
  ADD COLUMN IF NOT EXISTS "introCoverUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "introHeadline" TEXT;
