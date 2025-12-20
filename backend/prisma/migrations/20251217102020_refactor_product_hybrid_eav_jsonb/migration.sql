/*
  Warnings:

  - You are about to drop the column `brand` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `color` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `discount` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `meta` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `productType` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `size` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `specs` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `state` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `versions` on the `Product` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[sku]` on the table `Product` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex (Safe - only if exists)
DROP INDEX IF EXISTS "Product_attributes_idx";

-- DropIndex (Safe - only if exists)
DROP INDEX IF EXISTS "Product_variants_idx";

-- AlterTable - Drop old columns
ALTER TABLE "Product" DROP COLUMN IF EXISTS "brand",
DROP COLUMN IF EXISTS "color",
DROP COLUMN IF EXISTS "discount",
DROP COLUMN IF EXISTS "meta",
DROP COLUMN IF EXISTS "productType",
DROP COLUMN IF EXISTS "size",
DROP COLUMN IF EXISTS "specs",
DROP COLUMN IF EXISTS "state",
DROP COLUMN IF EXISTS "type",
DROP COLUMN IF EXISTS "versions";

-- CreateIndex (Safe - only if not exists)
CREATE UNIQUE INDEX IF NOT EXISTS "Product_sku_key" ON "Product"("sku");

-- Add performance indexes (Safe)
CREATE INDEX IF NOT EXISTS "Product_storeId_idx" ON "Product"("storeId");
CREATE INDEX IF NOT EXISTS "Product_category_idx" ON "Product"("category");
CREATE INDEX IF NOT EXISTS "Product_stockStatus_idx" ON "Product"("stockStatus");
CREATE INDEX IF NOT EXISTS "Product_attributes_idx" ON "Product" USING GIN ("attributes");
CREATE INDEX IF NOT EXISTS "Product_variants_idx" ON "Product" USING GIN ("variants");
