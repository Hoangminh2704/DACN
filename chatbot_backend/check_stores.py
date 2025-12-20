"""
Check stores and products in database
"""
import psycopg2
import re
import os
from dotenv import load_dotenv

load_dotenv()

def clean_database_url(url: str) -> str:
    """Remove query params from URL"""
    return re.sub(r'\?.*$', '', url)

# Connect
url = clean_database_url(os.getenv('DATABASE_URL'))
conn = psycopg2.connect(url)
cur = conn.cursor()

# Get stores
cur.execute("""
    SELECT 
        s.id, 
        s.name,
        s.slug,
        (SELECT COUNT(*) FROM "Product" WHERE "storeId" = s.id) as product_count
    FROM "Store" s
    ORDER BY s."createdAt" DESC
    LIMIT 20
""")

rows = cur.fetchall()

print('\n' + '='*70)
print('📊 STORES IN DATABASE')
print('='*70)

if not rows:
    print('❌ No stores found!')
else:
    for r in rows:
        store_id = r[0]
        name = r[1]
        slug = r[2]
        count = r[3]
        print(f'\n🏪 {name} ({slug})')
        print(f'   ID: {store_id}')
        print(f'   Products: {count}')

# Check Thanh Le Shop specifically
print('\n' + '='*70)
print('🔍 THANH LE SHOP DETAILS')
print('='*70)

cur.execute("""
    SELECT 
        s.id,
        s.name,
        s.slug,
        (SELECT COUNT(*) FROM "Product" WHERE "storeId" = s.id) as product_count
    FROM "Store" s
    WHERE s.slug = 'thanh-le-shop'
    LIMIT 1
""")

thanh_le = cur.fetchone()
if thanh_le:
    print(f'\n✅ Found Thanh Le Shop:')
    print(f'   ID: {thanh_le[0]}')
    print(f'   Name: {thanh_le[1]}')
    print(f'   Slug: {thanh_le[2]}')
    print(f'   Products: {thanh_le[3]}')
    
    if thanh_le[3] > 0:
        # Get sample products
        cur.execute("""
            SELECT id, "productName", category, price, quantity
            FROM "Product"
            WHERE "storeId" = %s
            LIMIT 5
        """, (thanh_le[0],))
        
        products = cur.fetchall()
        print(f'\n   📦 Sample products:')
        for p in products:
            print(f'      • {p[1]} - {p[2]} - ${p[3]} (qty: {p[4]})')
else:
    print('❌ Thanh Le Shop not found!')

cur.close()
conn.close()

print('\n' + '='*70 + '\n')
