import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const MERCHANT_ID = '11111111-1111-4111-8111-111111111111';

const categories = [
  {
    id: '20000000-0000-4000-8000-000000000001',
    name: 'Coffee',
    sortOrder: 1,
    items: [
      { id: '30000000-0000-4000-8000-000000000001', name: 'Espresso', priceCents: 700, isAvailable: true, description: 'Single origin, double shot' },
      { id: '30000000-0000-4000-8000-000000000002', name: 'Latte', priceCents: 1200, isAvailable: true, description: 'Espresso with steamed milk' },
      { id: '30000000-0000-4000-8000-000000000003', name: 'Flat White', priceCents: 1300, isAvailable: true, description: null },
    ],
  },
  {
    id: '20000000-0000-4000-8000-000000000002',
    name: 'Pastries',
    sortOrder: 2,
    items: [
      { id: '30000000-0000-4000-8000-000000000004', name: 'Butter Croissant', priceCents: 850, isAvailable: true, description: null },
      { id: '30000000-0000-4000-8000-000000000005', name: 'Chocolate Muffin', priceCents: 900, isAvailable: false, description: 'Out of stock for the day' },
    ],
  },
  {
    id: '20000000-0000-4000-8000-000000000003',
    name: 'Cold Drinks',
    sortOrder: 3,
    items: [
      { id: '30000000-0000-4000-8000-000000000006', name: 'Iced Lemon Tea', priceCents: 800, isAvailable: true, description: null },
    ],
  },
];

async function main(): Promise<void> {
  await prisma.merchant.upsert({
    where: { id: MERCHANT_ID },
    update: { name: 'Zus Corner Cafe' },
    create: { id: MERCHANT_ID, name: 'Zus Corner Cafe' },
  });

  for (const category of categories) {
    await prisma.category.upsert({
      where: { id: category.id },
      update: { name: category.name, sortOrder: category.sortOrder },
      create: {
        id: category.id,
        merchantId: MERCHANT_ID,
        name: category.name,
        sortOrder: category.sortOrder,
      },
    });

    for (const item of category.items) {
      await prisma.menuItem.upsert({
        where: { id: item.id },
        update: {
          name: item.name,
          priceCents: item.priceCents,
          isAvailable: item.isAvailable,
          description: item.description,
        },
        create: {
          id: item.id,
          merchantId: MERCHANT_ID,
          categoryId: category.id,
          name: item.name,
          description: item.description,
          priceCents: item.priceCents,
          currency: 'MYR',
          isAvailable: item.isAvailable,
        },
      });
    }
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
