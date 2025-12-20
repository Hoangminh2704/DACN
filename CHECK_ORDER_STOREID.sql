-- ================================
-- SQL Query để kiểm tra StoreId của Orders
-- ================================

-- 1️⃣ Kiểm tra tất cả Orders và storeId của chúng
SELECT 
    id AS "Order ID",
    "storeId" AS "Store ID",
    "userId" AS "User ID",
    "totalAmount" AS "Total",
    status,
    "createdAt"
FROM "Order"
ORDER BY "createdAt" DESC
LIMIT 20;

-- 2️⃣ Kiểm tra Store ID của admin "Dolly Shop AWssss"
SELECT 
    id AS "Store ID",
    name AS "Store Name",
    slug,
    "userId" AS "Owner User ID"
FROM "Store"
WHERE name LIKE '%Dolly%' OR slug LIKE '%dolly%';

-- 3️⃣ So sánh: Orders vs Admin Shop
SELECT 
    o.id AS "Order ID",
    o."storeId" AS "Order's StoreId",
    s.name AS "Store Name",
    o.status,
    o."totalAmount"
FROM "Order" o
LEFT JOIN "Store" s ON o."storeId" = s.id
ORDER BY o."createdAt" DESC
LIMIT 20;

-- 4️⃣ Kiểm tra xem có Orders nào thuộc admin shop không
SELECT COUNT(*) AS "Orders Count"
FROM "Order"
WHERE "storeId" = '551fc070-4c56-4d08-9c2b-ed90954d3553';

-- 5️⃣ Tìm storeId của 4 orders PENDING
SELECT 
    o.id,
    o."storeId",
    s.name AS "Store Name",
    o.status,
    o."createdAt"
FROM "Order" o
LEFT JOIN "Store" s ON o."storeId" = s.id
WHERE o.status = 'PENDING'
ORDER BY o."createdAt" DESC
LIMIT 10;
