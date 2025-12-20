-- ================================
-- FIX: Update existing orders to correct storeId
-- ================================

-- Step 1: Tìm storeId của "Dolly Shop AWssss"
SELECT id, name, slug FROM "Store" WHERE name LIKE '%Dolly%';
-- Expected: 551fc070-4c56-4d08-9c2b-ed90954d3553

-- Step 2: Xem orders hiện tại thuộc shop nào
SELECT 
    o.id,
    o."storeId",
    s.name AS "Current Store",
    o.status,
    o."totalAmount",
    o."createdAt"
FROM "Order" o
LEFT JOIN "Store" s ON o."storeId" = s.id
WHERE o.status = 'PENDING'
ORDER BY o."createdAt" DESC;

-- Step 3: Update tất cả orders PENDING về đúng Dolly Shop
-- ⚠️ CHẠY CẨN THẬN - BACKUP DATABASE TRƯỚC!
UPDATE "Order"
SET "storeId" = '551fc070-4c56-4d08-9c2b-ed90954d3553'
WHERE status = 'PENDING'
  AND "storeId" != '551fc070-4c56-4d08-9c2b-ed90954d3553';

-- Step 4: Verify sau khi update
SELECT 
    o.id,
    o."storeId",
    s.name AS "Store Name",
    o.status,
    o."totalAmount"
FROM "Order" o
LEFT JOIN "Store" s ON o."storeId" = s.id
WHERE o."storeId" = '551fc070-4c56-4d08-9c2b-ed90954d3553';
