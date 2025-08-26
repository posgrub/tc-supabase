const { createClient } = require('@supabase/supabase-js');

// Test Supabase connection
async function testConnection() {
  try {
    console.log('🔍 Testing Supabase connection...');
    
    // Create Supabase client with service key for admin access
    const supabase = createClient(
      'https://tcdb1.poseztech.com',
      'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJzdXBhYmFzZSIsImlhdCI6MTc1NTc2ODcyMCwiZXhwIjo0OTExNDQyMzIwLCJyb2xlIjoic2VydmljZV9yb2xlIn0.nabblwpKfP7ZuToHe_52BvKcQKL0_C3bX_SBBoRbVd0'
    );
    
    console.log('✅ Supabase client created successfully');
    
    // Test a simple query
    console.log('🔍 Testing database query...');
    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .limit(1);
    
    if (error) {
      console.log('❌ Query error:', error.message);
    } else {
      console.log('✅ Database query successful!');
      console.log('📊 Data received:', data ? data.length : 0, 'rows');
    }
    
  } catch (error) {
    console.log('❌ Connection failed:', error.message);
  }
}

// Run the test
testConnection();
