-- ================================
-- VERIFY: Check exact storeId
-- ================================

-- 1. Tìm tất cả shops có tên Dolly
SELECT 
    id AS "Store ID",
    name AS "Store Name",
    slug,
    "ownerId"
FROM "Store"
WHERE name ILIKE '%Dolly%' OR name ILIKE '%AWssss%'
ORDER BY "createdAt" DESC;

-- 2. Tìm order ORD-1766048203306 và storeId của nó
SELECT 
    id AS "Order ID",
    "storeId" AS "Store ID",
    "customerName",
    total,
    status,
    "createdAt"
FROM "Order"
WHERE id = 'ORD-1766048203306';

-- 3. Kiểm tra xem có orders nào thuộc storeId hiện tại không
-- REPLACE với storeId từ console: 55f1c67b-4c56-44d0-9e2b-ed909544d553
SELECT 
    COUNT(*) AS "Order Count"
FROM "Order"
WHERE "storeId" = '55f1c67b-4c56-44d0-9e2b-ed909544d553';

-- 4. Tìm storeId có orders
SELECT 
    o."storeId",
    s.name AS "Store Name",
    COUNT(o.id) AS "Order Count"
FROM "Order" o
LEFT JOIN "Store" s ON o."storeId" = s.id
WHERE o.status = 'PENDING'
GROUP BY o."storeId", s.name
ORDER BY "Order Count" DESC;
