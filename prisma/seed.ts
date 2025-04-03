import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // Create the system user
  const systemUser = await prisma.users.create({
    data: {
      user_email: 'system@timeclock.com',
      password_hash: await bcrypt.hash('system', 10),
      address: '',
      phone: '',
    },
  });

  // Create a test restaurant
  await prisma.restaurants.create({
    data: {
      user_id: systemUser.id,
      restaurant_name: 'Test Restaurant',
    },
  });

  // The rest of the data will be populated by the database triggers
  console.log('Seed completed successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  }); 