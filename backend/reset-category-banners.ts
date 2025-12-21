import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function reset() {
  // Reset categoryBanners về null để backend tạo array mới
  await prisma.store.update({
    where: { id: '55f1c67b-4c56-44d0-9e2b-ed90954d3553' },
    data: { 
      categoryBanners: null 
    }
  });
  
  console.log('✅ Reset categoryBanners to null');
  console.log('📝 Now upload a new banner in admin UI to test append logic');
  
  await prisma.$disconnect();
}

reset();
