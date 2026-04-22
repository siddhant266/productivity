// Seed file: Creates User1 and User2 in the database
// Run: npx ts-node prisma/seed.ts

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create User1
  const user1 = await prisma.user.upsert({
    where: { name: 'Siddhant' },
    update: {},
    create: { name: 'Siddhant' },
  });
  console.log(`✅ Created user: ${user1.name} (id: ${user1.id})`);

  // Create User2
  const user2 = await prisma.user.upsert({
    where: { name: 'Charvi' },
    update: {},
    create: { name: 'Charvi' },
  });
  console.log(`✅ Created user: ${user2.name} (id: ${user2.id})`);

  console.log('🎉 Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
