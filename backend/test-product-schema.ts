// Test script to verify Product model refactoring
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function testProductSchema() {
  try {
    console.log("🔍 Testing Product Schema...\n");

    // 1. Fetch one product
    const product = await prisma.product.findFirst({
      select: {
        id: true,
        storeId: true,
        productName: true,
        sku: true,
        price: true,
        attributes: true,
        variants: true,
        // These should NOT exist anymore (commented out to test)
        // color: true,
        // size: true,
        // brand: true,
      },
    });

    console.log("✅ Product fetched successfully!");
    console.log("📦 Sample Product:", JSON.stringify(product, null, 2));

    // 2. Test creating product with new JSONB fields
    const testProduct = await prisma.product.create({
      data: {
        storeId: product?.storeId || "test-store-id",
        productName: "Test iPhone 15 Pro",
        sku: `TEST-${Date.now()}`,
        category: "Smartphones",
        price: 29990000,
        quantity: 10,
        attributes: {
          Brand: "Apple",
          Screen: "6.7 inch OLED",
          RAM: "8GB",
          Chip: "A17 Pro",
        },
        variants: [
          {
            sku: `VAR-BLUE-128-${Date.now()}`,
            color: "Blue Titanium",
            size: "128GB",
            stock: 5,
            price: 29990000,
          },
          {
            sku: `VAR-BLACK-256-${Date.now()}`,
            color: "Black Titanium",
            size: "256GB",
            stock: 5,
            price: 34990000,
          },
        ],
      },
    });

    console.log("\n✅ Test product created with JSONB fields!");
    console.log("📦 Created Product:", JSON.stringify(testProduct, null, 2));

    // 3. Clean up test data
    await prisma.product.delete({ where: { id: testProduct.id } });
    console.log("\n🗑️  Test product deleted");

    console.log("\n🎉 MIGRATION SUCCESSFUL! Schema is working correctly.");
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

testProductSchema();
