import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function cleanDatabase() {
  try {
    // Delete all data in reverse order of dependencies
    await prisma.time_cards.deleteMany({});
    await prisma.user_restaurant_access.deleteMany({});
    await prisma.restaurant_settings.deleteMany({});
    await prisma.employees.deleteMany({});
    await prisma.jobs.deleteMany({});
    await prisma.labor_groups.deleteMany({});
    await prisma.skills.deleteMany({});
    await prisma.termination_reasons.deleteMany({});
    await prisma.restaurants.deleteMany({});
    await prisma.users.deleteMany({});
    await prisma.companies.deleteMany({});
    
    console.log('Database cleaned successfully');
  } catch (error) {
    console.error('Error while cleaning database:', error);
    throw error;
  }
}

async function main() {
  // First clean the database
  await cleanDatabase();

  try {
    // Create the initial company
    const company = await prisma.companies.create({
      data: {
        company_name: 'System Company',
      },
    });

    // Create the system user
    const systemUser = await prisma.users.create({
      data: {
        user_email: 'system@timeclock.com',
        password_hash: await bcrypt.hash('system', 10),
        company_id: company.id,
        address: '',
        state: '',
        zip_code: '',
        phone: '',
        is_company_admin: true
      },
    });

    // Create a test restaurant
    const restaurant = await prisma.restaurants.create({
      data: {
        user_id: systemUser.id,
        company_id: company.id,
        restaurant_name: 'Test Restaurant',
      },
    });

    // Create default labor groups
    await prisma.labor_groups.createMany({
      data: [
        { restaurant_id: restaurant.restaurant_id, name: 'FOH' },
        { restaurant_id: restaurant.restaurant_id, name: 'BOH' },
        { restaurant_id: restaurant.restaurant_id, name: 'Management' }
      ]
    });

    // Create default skills
    await prisma.skills.createMany({
      data: [
        { restaurant_id: restaurant.restaurant_id, name: 'Cook', code: 'C' },
        { restaurant_id: restaurant.restaurant_id, name: 'Server', code: 'S' },
        { restaurant_id: restaurant.restaurant_id, name: 'Bartender', code: 'B' }
      ]
    });

    // Create default termination reasons
    await prisma.termination_reasons.createMany({
      data: [
        { restaurant_id: restaurant.restaurant_id, termination_id: 1, name: 'Late', reason: 'Employee was consistently late beyond the allowed limit.' },
        { restaurant_id: restaurant.restaurant_id, termination_id: 2, name: 'Rude', reason: 'Employee exhibited inappropriate behavior.' },
        { restaurant_id: restaurant.restaurant_id, termination_id: 3, name: 'Theft', reason: 'Employee was found guilty of theft.' }
      ]
    });

    // Create default jobs
    await prisma.jobs.createMany({
      data: [
        { 
          restaurant_id: restaurant.restaurant_id,
          job_id: 1,
          labor_group_id: 1,
          name: 'Server',
          is_active: true,
          is_employee: true
        },
        { 
          restaurant_id: restaurant.restaurant_id,
          job_id: 2,
          labor_group_id: 3,
          name: 'Manager',
          is_active: true,
          is_admin: true
        },
        { 
          restaurant_id: restaurant.restaurant_id,
          job_id: 3,
          labor_group_id: 1,
          name: 'Bartender',
          is_active: true,
          is_employee: true
        }
      ]
    });

    console.log('Seed completed successfully');
  } catch (error) {
    console.error('Error during seeding:', error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error('Failed to seed database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  }); 