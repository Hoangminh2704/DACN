import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function testSearch() {
  const result = await prisma.product.findMany({
    where: {
      OR: [
        { name: { contains: "Apple", mode: "insensitive" } },
        { productName: { contains: "Apple", mode: "insensitive" } },
        { brand: { contains: "Apple", mode: "insensitive" } },
      ],
    },
    take: 10,
  });

  console.log("Search results:", result.length);
  console.log(result.map((p) => ({ id: p.id, name: p.name, brand: p.brand })));
}

testSearch();
