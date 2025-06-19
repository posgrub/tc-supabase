const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function verifyConstraints() {
  try {
    console.log('🔍 Verifying database constraints...\n');
    
    // Check for CHECK constraints
    const constraints = await prisma.$queryRaw`
      SELECT constraint_name, table_name, constraint_type 
      FROM information_schema.table_constraints 
      WHERE constraint_schema = 'public' AND constraint_type = 'CHECK' 
      ORDER BY table_name, constraint_name
    `;
    
    console.log('✅ CHECK Constraints found:');
    console.table(constraints);
    
    // Check for specific restaurant_settings constraints
    const restaurantSettingsConstraints = await prisma.$queryRaw`
      SELECT constraint_name, table_name 
      FROM information_schema.table_constraints 
      WHERE constraint_schema = 'public' 
        AND constraint_type = 'CHECK' 
        AND table_name = 'restaurant_settings'
      ORDER BY constraint_name
    `;
    
    console.log('\n🏪 Restaurant Settings Constraints:');
    console.table(restaurantSettingsConstraints);
    
    // Check total count
    const totalConstraints = await prisma.$queryRaw`
      SELECT COUNT(*) as total_check_constraints
      FROM information_schema.table_constraints 
      WHERE constraint_schema = 'public' AND constraint_type = 'CHECK'
    `;
    
    console.log(`\n📊 Total CHECK constraints: ${totalConstraints[0].total_check_constraints}`);
    
  } catch (error) {
    console.error('❌ Error verifying constraints:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script if called directly
if (require.main === module) {
  verifyConstraints()
    .then(() => {
      console.log('\n✅ Constraint verification completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Constraint verification failed:', error);
      process.exit(1);
    });
}

module.exports = { verifyConstraints }; 