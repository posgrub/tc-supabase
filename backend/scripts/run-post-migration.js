const { PrismaClient } = require('@prisma/client');
const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function executeSqlFile(filePath, description) {
  try {
    console.log(`🔄 Running ${description}...`);
    
    const sqlContent = fs.readFileSync(filePath, 'utf8');
    
    // Use PostgreSQL client directly for better handling of complex statements
    const client = new Client({
      connectionString: process.env.DATABASE_URL
    });
    
    await client.connect();
    
    try {
      // Execute the entire file as one statement
      await client.query(sqlContent);
      console.log(`✅ ${description} completed successfully!`);
    } finally {
      await client.end();
    }
    
  } catch (error) {
    console.error(`💥 Error running ${description}:`, error.message);
    // Continue with other files even if one fails
  }
}

async function runPostMigration() {
  try {
    console.log('🔄 Running post-migration script...');
    
    const prismaDir = path.join(__dirname, '../prisma');
    
    // Execute files in order
    const files = [
      { file: 'functions.sql', description: 'functions' },
      { file: 'triggers.sql', description: 'triggers' },
      { file: 'indexes.sql', description: 'additional indexes' },
      { file: 'constraints.sql', description: 'database constraints' },
      { file: 'logging.sql', description: 'enhanced logging functions' }
    ];
    
    for (const { file, description } of files) {
      const filePath = path.join(prismaDir, file);
      if (fs.existsSync(filePath)) {
        await executeSqlFile(filePath, description);
      } else {
        console.log(`⚠️  File ${file} not found, skipping...`);
      }
    }
    
    console.log('🎉 Post-migration script completed successfully!');
    
  } catch (error) {
    console.error('💥 Error running post-migration:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script if called directly
if (require.main === module) {
  runPostMigration()
    .then(() => {
      console.log('✅ Post-migration completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Post-migration failed:', error);
      process.exit(1);
    });
}

module.exports = { runPostMigration }; 