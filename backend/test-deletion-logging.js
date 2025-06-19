// Test script to verify deletion logging
const { PrismaClient } = require('./src/lib/prisma');
const prisma = new PrismaClient();

async function testDeletionLogging() {
  try {
    console.log('Testing deletion logging...');
    
    // Get the most recent time card log
    const recentLog = await prisma.time_card_logs.findFirst({
      where: {
        action_type: 'TIME_CARD_DELETE'
      },
      orderBy: {
        created_at: 'desc'
      },
      include: {
        created_by_usr: true
      }
    });

    if (recentLog) {
      console.log('Most recent deletion log:');
      console.log('- Action Type:', recentLog.action_type);
      console.log('- Created At:', recentLog.created_at);
      console.log('- Action Details:', recentLog.action_details);
      console.log('- Created By User:', recentLog.created_by_usr?.user_email || 'Unknown');
      
      // Check if source is in action_details
      if (recentLog.action_details && recentLog.action_details.source) {
        console.log('- Source from action_details:', recentLog.action_details.source);
      } else {
        console.log('- Source: Not found in action_details');
      }
    } else {
      console.log('No deletion logs found');
    }

    // Also check recent logs to see the pattern
    const recentLogs = await prisma.time_card_logs.findMany({
      orderBy: {
        created_at: 'desc'
      },
      take: 5,
      include: {
        created_by_usr: true
      }
    });

    console.log('\nRecent logs:');
    recentLogs.forEach((log, index) => {
      console.log(`${index + 1}. ${log.action_type} - ${log.created_at}`);
      if (log.action_details && log.action_details.source) {
        console.log(`   Source: ${log.action_details.source}`);
      }
      if (log.created_by_usr) {
        console.log(`   User: ${log.created_by_usr.user_email}`);
      }
    });

  } catch (error) {
    console.error('Error testing deletion logging:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testDeletionLogging(); 