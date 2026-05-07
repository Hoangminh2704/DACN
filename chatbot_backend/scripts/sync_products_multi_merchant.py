"""
Script để sync products từ PostgreSQL database vào vector store
Support multi-merchant với isolation hoàn toàn
"""
import sys
import os
import asyncio
from typing import List, Dict, Any
import psycopg2
from psycopg2.extras import RealDictCursor
import re

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

from config.settings import settings
from services.sync_service import sync_service


def clean_database_url(url: str) -> str:
    """
    Clean database URL để compatible với psycopg2
    Strip ?pgbouncer=true và các params khác
    """
    cleaned = re.sub(r'\?.*$', '', url)
    return cleaned


def fetch_products_by_merchant(merchant_id: str) -> List[Dict[str, Any]]:
    """
    Fetch tất cả products của một merchant từ database
    
    Args:
        merchant_id: Merchant/Store ID
        
    Returns:
        List of product dictionaries
    """
    try:
        # Connect to database
        db_url = clean_database_url(settings.DATABASE_URL)
        conn = psycopg2.connect(db_url)
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        # Query products for this merchant only
        query = """
            SELECT 
                id,
                "storeId",
                sku,
                "productName",
                category,
                price,
                "oldPrice",
                quantity,
                "imageUrl",
                "imageUrls",
                description,
                "stockStatus",
                attributes,
                variants,
                "createdAt",
                "updatedAt"
            FROM "Product"
            WHERE "storeId" = %s
            ORDER BY "createdAt" DESC
        """
        
        cursor.execute(query, (merchant_id,))
        products = cursor.fetchall()
        
        cursor.close()
        conn.close()
        
        # Convert to dict
        product_list = []
        for row in products:
            product = dict(row)
            product_list.append(product)
        
        print(f"✅ Fetched {len(product_list)} products for merchant {merchant_id}")
        return product_list
        
    except Exception as e:
        print(f"❌ Error fetching products: {e}")
        return []


def fetch_all_merchants() -> List[str]:
    """
    Fetch danh sách tất cả merchant IDs từ database
    
    Returns:
        List of merchant IDs
    """
    try:
        db_url = clean_database_url(settings.DATABASE_URL)
        conn = psycopg2.connect(db_url)
        cursor = conn.cursor()
        
        query = 'SELECT DISTINCT "storeId" FROM "Product" WHERE "storeId" IS NOT NULL'
        cursor.execute(query)
        
        merchant_ids = [row[0] for row in cursor.fetchall()]
        
        cursor.close()
        conn.close()
        
        print(f"✅ Found {len(merchant_ids)} merchants")
        return merchant_ids
        
    except Exception as e:
        print(f"❌ Error fetching merchants: {e}")
        return []


async def sync_merchant_products(merchant_id: str):
    """
    Sync tất cả products của một merchant
    
    Args:
        merchant_id: Merchant ID
    """
    print(f"\n{'='*60}")
    print(f"🔄 Syncing products for merchant: {merchant_id}")
    print(f"{'='*60}")
    
    # Fetch products
    products = fetch_products_by_merchant(merchant_id)
    
    if not products:
        print(f"⚠️  No products found for merchant {merchant_id}")
        return
    
    # Sync each product
    job_ids = []
    for product in products:
        # Convert product to format expected by sync_service
        product_data = {
            "id": product["id"],
            "productName": product.get("productName", ""),
            "category": product.get("category", ""),
            "price": product.get("price", 0),
            "description": product.get("description", ""),
            "attributes": product.get("attributes", {}),
            "variants": product.get("variants", []),
            "stockStatus": product.get("stockStatus", ""),
        }
        
        job_id = await sync_service.sync_product(
            merchant_id=merchant_id,
            product_id=str(product["id"]),
            action="add",
            product_data=product_data
        )
        job_ids.append(job_id)
    
    print(f"✅ Created {len(job_ids)} sync jobs for merchant {merchant_id}")
    
    # Wait a bit for jobs to complete
    await asyncio.sleep(2)
    
    # Check job statuses
    completed = 0
    failed = 0
    for job_id in job_ids:
        job = sync_service.get_job_status(job_id)
        if job:
            if job.status == "COMPLETED":
                completed += 1
            elif job.status == "FAILED":
                failed += 1
                print(f"❌ Job {job_id} failed: {job.error_message}")
    
    print(f"\n📊 Sync summary for merchant {merchant_id}:")
    print(f"   Total: {len(job_ids)}")
    print(f"   Completed: {completed}")
    print(f"   Failed: {failed}")
    print(f"   Pending: {len(job_ids) - completed - failed}")


async def sync_all_merchants():
    """Sync products cho tất cả merchants"""
    print("🚀 Starting full sync for all merchants...")
    
    merchant_ids = fetch_all_merchants()
    
    if not merchant_ids:
        print("❌ No merchants found")
        return
    
    for merchant_id in merchant_ids:
        await sync_merchant_products(merchant_id)
        await asyncio.sleep(1)  # Small delay between merchants
    
    print("\n" + "="*60)
    print("✅ ALL MERCHANTS SYNCED")
    print("="*60)


async def sync_single_merchant(merchant_id: str):
    """Sync products cho một merchant cụ thể"""
    await sync_merchant_products(merchant_id)


if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description="Sync products to vector store")
    parser.add_argument(
        "--merchant",
        type=str,
        help="Merchant ID to sync (leave empty to sync all)"
    )
    
    args = parser.parse_args()
    
    if args.merchant:
        print(f"🎯 Syncing single merchant: {args.merchant}")
        asyncio.run(sync_single_merchant(args.merchant))
    else:
        print("🌐 Syncing all merchants")
        asyncio.run(sync_all_merchants())
