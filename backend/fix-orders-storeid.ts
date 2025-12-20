import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function fixOrdersStoreId() {
  try {
    console.log("🔍 Starting order storeId fix...\n");

    // 1. Find all Dolly shops
    const dollyShops = await prisma.store.findMany({
      where: {
        OR: [
          { name: { contains: "Dolly", mode: "insensitive" } },
          { name: { contains: "AWssss", mode: "insensitive" } },
        ],
      },
    });

    console.log(`🔍 Found ${dollyShops.length} Dolly shops:\n`);
    dollyShops.forEach((shop, index) => {
      console.log(`${index + 1}. Name: "${shop.name}"`);
      console.log(`   ID: ${shop.id}`);
      console.log(`   Slug: ${shop.slug}\n`);
    });

    // 2. Get the admin's shop ID - using the correct one from database
    // From console: 551fc070-4c56-4d08-9c2b-ed90954d3553
    // From database: 55f1c67b-4c56-44d0-9e2b-ed90954d3553 (Dolly Shop AWSsss)

    // Let's check both IDs
    console.log("\n🔍 Checking admin's storeId...");
    const consoleStoreId = "551fc070-4c56-4d08-9c2b-ed90954d3553"; // From console log
    const dbStoreId = "55f1c67b-4c56-44d0-9e2b-ed90954d3553"; // From database

    let dollyShop = await prisma.store.findUnique({
      where: { id: consoleStoreId },
    });

    if (!dollyShop) {
      console.log(
        `❌ Store ID from console (${consoleStoreId}) not found in database`
      );
      console.log(`🔄 Trying database ID: ${dbStoreId}`);
      dollyShop = await prisma.store.findUnique({
        where: { id: dbStoreId },
      });
    }

    if (!dollyShop) {
      console.error("❌ Cannot find Dolly Shop AWssss in database!");
      return;
    }

    console.log("✅ Found Dolly Shop:");
    console.log(`   Name: ${dollyShop.name}`);
    console.log(`   ID: ${dollyShop.id}`);
    console.log(`   Slug: ${dollyShop.slug}\n`);

    // 2. Find all PENDING orders with different storeId
    const wrongStoreOrders = await prisma.order.findMany({
      where: {
        status: "PENDING",
        storeId: {
          not: dollyShop.id,
        },
      },
      include: {
        store: true,
        items: true,
      },
    });

    console.log(
      `📦 Found ${wrongStoreOrders.length} orders with wrong storeId\n`
    );

    if (wrongStoreOrders.length === 0) {
      console.log("✨ No orders need to be fixed!");
      return;
    }

    // 3. Show orders to be updated
    console.log("Orders to be updated:");
    wrongStoreOrders.forEach((order, index) => {
      console.log(`\n${index + 1}. Order ID: ${order.id}`);
      console.log(`   Current Store: ${order.store?.name || "Unknown"}`);
      console.log(`   Current StoreId: ${order.storeId}`);
      console.log(`   Status: ${order.status}`);
      console.log(`   Total: $${order.total}`);
      console.log(`   Items: ${order.items.length}`);
    });

    console.log(
      "\n❓ Do you want to update these orders to Dolly Shop AWssss?"
    );
    console.log("⚠️  This will change the storeId of all listed orders.");
    console.log("\nTo proceed, re-run this script with --confirm flag:\n");
    console.log("   npx ts-node fix-orders-storeid.ts --confirm\n");

    // 4. Check for confirm flag
    if (process.argv.includes("--confirm")) {
      console.log("\n🔄 Updating orders...");

      const result = await prisma.order.updateMany({
        where: {
          id: {
            in: wrongStoreOrders.map((o) => o.id),
          },
        },
        data: {
          storeId: dollyShop.id,
        },
      });

      console.log(`\n✅ Successfully updated ${result.count} orders!`);

      // 5. Verify the update
      const verifyOrders = await prisma.order.findMany({
        where: {
          storeId: dollyShop.id,
          status: "PENDING",
        },
      });

      console.log(
        `\n✨ Dolly Shop AWssss now has ${verifyOrders.length} PENDING orders`
      );
    }
  } catch (error) {
    console.error("❌ Error:", error);
  } finally {
    await prisma.$disconnect();
  }
}

fixOrdersStoreId();
