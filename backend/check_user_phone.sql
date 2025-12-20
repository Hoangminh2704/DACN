-- Check user information in database
-- Run this in your PostgreSQL/Supabase SQL editor

-- 1. Check if your user has phoneNumber
SELECT 
  id, 
  email, 
  username, 
  "phoneNumber", 
  address,
  role,
  "createdAt"
FROM "User" 
WHERE email = 'mimemiez1@gmail.com';  -- Replace with your email

-- 2. If phoneNumber is NULL, update it:
UPDATE "User" 
SET "phoneNumber" = '0987654321'  -- Replace with your phone
WHERE email = 'mimemiez1@gmail.com';

-- 3. Verify update
SELECT email, "phoneNumber" FROM "User" WHERE email = 'mimemiez1@gmail.com';

-- 4. Check all users without phone numbers
SELECT id, email, username, "phoneNumber" 
FROM "User" 
WHERE "phoneNumber" IS NULL OR "phoneNumber" = '';
