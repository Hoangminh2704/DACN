-- Chạy query này để check data trong DB
SELECT id, name, "productName", brand, category, "productType"
FROM "Product"
WHERE 
  name ILIKE '%apple%' 
  OR "productName" ILIKE '%apple%'
  OR brand ILIKE '%apple%'
LIMIT 10;
