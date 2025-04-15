import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testConnection() {
  try {
    // Test connection by creating a test user
    const testUser = await prisma.users.create({
      data: {
        user_email: `test${Date.now()}@example.com`,
        password_hash: 'hashed_password',
        address: '123 Test St',
        phone: '555-0123'
      }
    });
    console.log('Database connection successful!');
    console.log('Created test user:', testUser);

    // Test restaurant creation
    const testRestaurant = await prisma.restaurants.create({
      data: {
        user_id: testUser.id,
        restaurant_name: 'Test Restaurant'
      }
    });
    console.log('Created test restaurant:', testRestaurant);

    // Test user_restaurant_access creation
    const access = await prisma.user_restaurant_access.create({
      data: {
        user_id: testUser.id,
        restaurant_id: testRestaurant.restaurant_id,
        can_edit_users: true,
        can_edit_labor: true,
        can_edit_settings: true,
        can_edit_skills: true,
        can_edit_termination_reasons: true,
        can_edit_time_cards: true,
        can_edit_employees: true
      }
    });
    console.log('Created user_restaurant_access:', access);

    // Test restaurant_settings creation
    const settings = await prisma.restaurant_settings.create({
      data: {
        restaurant_id: testRestaurant.restaurant_id,
        address: '123 Restaurant St',
        city: 'Test City',
        state: 'TX',
        zip_code: '12345',
        minimum_wage: 15.00
      }
    });
    console.log('Created restaurant_settings:', settings);

  } catch (error) {
    console.error('Error testing database:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testConnection(); 