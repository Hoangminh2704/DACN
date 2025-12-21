import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function check() {
  const data = await prisma.store.findUnique({
    where: { id: '55f1c67b-4c56-44d0-9e2b-ed90954d3553' },
    select: { 
      categoryBanners: true, 
      verticalBanner: true,
      heroBanners: true 
    }
  });
  
  console.log('🔍 RAW DATABASE DATA:');
  console.log('categoryBanners:', JSON.stringify(data?.categoryBanners, null, 2));
  console.log('Type:', typeof data?.categoryBanners);
  console.log('Is Array:', Array.isArray(data?.categoryBanners));
  console.log('\n📊 Comparison with heroBanners:');
  console.log('heroBanners:', JSON.stringify(data?.heroBanners, null, 2));
  console.log('Type:', typeof data?.heroBanners);
  
  await prisma.$disconnect();
}

check();
