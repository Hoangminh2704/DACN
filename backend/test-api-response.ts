import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testAPI() {
  try {
    const store = await prisma.store.findUnique({
      where: { slug: 'minhtest' },
      select: {
        id: true,
        name: true,
        categoryBanners: true,
        verticalBanner: true,
        horizontalBanner: true,
        heroBanners: true,
      },
    });

    console.log('🔍 Raw database data:');
    console.log(JSON.stringify(store, null, 2));
    
    console.log('\n📊 Type check:');
    console.log('categoryBanners type:', typeof store?.categoryBanners);
    console.log('categoryBanners value:', store?.categoryBanners);
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testAPI();
