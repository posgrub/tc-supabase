import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
});

// Ensure proper connection handling
prisma.$connect()
  .then(() => console.log('Prisma client connected successfully'))
  .catch(err => {
    console.error('Prisma connection error:', err);
    process.exit(1);
  });

// Handle graceful shutdown
process.on('beforeExit', async () => {
  await prisma.$disconnect();
});

export default prisma; 