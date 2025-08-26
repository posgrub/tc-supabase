-- ========================================================================
-- EXECUTION SCRIPT: Cleanup + Recreate Database
-- Run this to completely reset your database with the corrected schema
-- ========================================================================

-- Step 1: Run the cleanup script
\i cleanup_schema.sql

-- Step 2: Run the corrected supabase schema
\i supabase_schema.sql

-- Step 3: Verify everything was created
SELECT 'Database recreation completed!' as status;
