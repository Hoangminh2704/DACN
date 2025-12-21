import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function verify() {
  const data = await prisma.store.findUnique({
    where: { id: '55f1c67b-4c56-44d0-9e2b-ed90954d3553' },
    select: { 
      categoryBanners: true
    }
  });
  
  console.log('🔍 DATABASE CONTENT:');
  console.log('Raw value:', data?.categoryBanners);
  console.log('Type:', typeof data?.categoryBanners);
  console.log('Is Array:', Array.isArray(data?.categoryBanners));
  console.log('JSON stringified:', JSON.stringify(data?.categoryBanners));
  
  // Test parsing
  if (typeof data?.categoryBanners === 'string') {
    console.log('\n⚠️ Data is STRING, parsing...');
    try {
      const parsed = JSON.parse(data.categoryBanners);
      console.log('✅ Parsed:', parsed);
    } catch (e) {
      console.log('❌ Parse failed:', e);
    }
  }
  
  await prisma.$disconnect();
}

verify();
