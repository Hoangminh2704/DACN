-- Check current bucket structure and create folders if needed
-- Run this in Supabase SQL Editor to see bucket info

-- List all storage buckets
SELECT * FROM storage.buckets;

-- Expected result: should show 'store-assets' bucket with public=true
