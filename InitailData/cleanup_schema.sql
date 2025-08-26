-- ========================================================================
-- APPLICATION-ONLY DATABASE CLEANUP SCRIPT
-- This script removes ONLY the timecard application tables, triggers, and functions
-- It preserves all Supabase system tables and infrastructure
-- Run this BEFORE running the corrected supabase_schema.sql
-- ========================================================================

-- Disable triggers temporarily to avoid conflicts
SET session_replication_role = replica;

-- NOTE: This script ONLY removes the timecard application objects
-- It preserves all Supabase system tables like:
-- - auth.* (authentication tables)
-- - storage.* (file storage tables) 
-- - realtime.* (real-time subscriptions)
-- - graphql_public.* (GraphQL schema)
-- - pg_* (PostgreSQL system tables)

-- ========================================================================
-- 1. DROP ALL TRIGGERS FIRST
-- ========================================================================

-- Drop triggers in reverse order of creation
DROP TRIGGER IF EXISTS trg_general_settings_updated ON general_settings;
DROP TRIGGER IF EXISTS trg_time_cards_updated ON time_cards;
DROP TRIGGER IF EXISTS trg_employees_updated ON employees;
DROP TRIGGER IF EXISTS trg_restaurants_updated ON restaurants;
DROP TRIGGER IF EXISTS trg_companies_updated ON companies;
DROP TRIGGER IF EXISTS trg_users_updated ON users;
DROP TRIGGER IF EXISTS trg_populate_defaults_after_insert ON restaurants;

-- ========================================================================
-- 2. DROP ALL FUNCTIONS
-- ========================================================================

-- Drop functions in reverse order of creation
DROP FUNCTION IF EXISTS trg_populate_on_restaurant_insert();
DROP FUNCTION IF EXISTS populate_defaults(INTEGER);
DROP FUNCTION IF EXISTS set_updated_at();

-- ========================================================================
-- 3. DROP ALL TABLES IN REVERSE DEPENDENCY ORDER
-- ========================================================================

-- Drop tables that reference other tables first
DROP TABLE IF EXISTS time_card_logs CASCADE;
DROP TABLE IF EXISTS time_cards CASCADE;
DROP TABLE IF EXISTS employees CASCADE;
DROP TABLE IF EXISTS jobs CASCADE;
DROP TABLE IF EXISTS termination_reasons CASCADE;
DROP TABLE IF EXISTS skills CASCADE;
DROP TABLE IF EXISTS labor_groups CASCADE;
DROP TABLE IF EXISTS user_restaurant_access CASCADE;
DROP TABLE IF EXISTS restaurant_settings CASCADE;
DROP TABLE IF EXISTS restaurants CASCADE;
DROP TABLE IF EXISTS general_settings CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS companies CASCADE;

-- ========================================================================
-- 4. DROP ALL ENUM TYPES
-- ========================================================================

-- Drop enums in reverse order of creation
DROP TYPE IF EXISTS skill_level CASCADE;
DROP TYPE IF EXISTS week_day CASCADE;
DROP TYPE IF EXISTS language_status CASCADE;
DROP TYPE IF EXISTS w4_status CASCADE;
DROP TYPE IF EXISTS employment_status CASCADE;
DROP TYPE IF EXISTS payroll_type CASCADE;
DROP TYPE IF EXISTS timezone_type CASCADE;

-- ========================================================================
-- 5. DROP ALL INDEXES (if any remain)
-- ========================================================================

-- Note: Most indexes are automatically dropped with their tables
-- This section is for any manually created indexes that might remain

-- ========================================================================
-- 6. DROP ALL POLICIES (RLS)
-- ========================================================================

-- Note: RLS policies are automatically dropped with their tables
-- This section is for any manually created policies that might remain

-- ========================================================================
-- 7. DROP ALL EXTENSIONS
-- ========================================================================

-- Drop extensions (be careful with this in production)
-- DROP EXTENSION IF EXISTS "uuid-ossp" CASCADE;
-- DROP EXTENSION IF EXISTS "pgcrypto" CASCADE;

-- ========================================================================
-- 8. VERIFICATION
-- ========================================================================

-- Check what remains (should be empty)
SELECT 
    schemaname,
    tablename,
    tableowner
FROM pg_tables 
WHERE schemaname = 'public' 
ORDER BY tablename;

-- Check for any remaining functions
SELECT 
    n.nspname as schema,
    p.proname as function_name
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
ORDER BY p.proname;

-- Check for any remaining triggers
SELECT 
    n.nspname as schema,
    t.tgname as trigger_name,
    c.relname as table_name
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_namespace n ON c.relnamespace = n.oid
WHERE n.nspname = 'public'
ORDER BY t.tgname;

-- Check for any remaining types
SELECT 
    n.nspname as schema,
    t.typname as type_name
FROM pg_type t
JOIN pg_namespace n ON t.typnamespace = n.oid
WHERE n.nspname = 'public'
ORDER BY t.typname;

-- ========================================================================
-- 8.1 SUPABASE SYSTEM TABLES VERIFICATION
-- ========================================================================

-- Show what Supabase system tables remain (these should NOT be touched)
SELECT 
    schemaname,
    tablename,
    tableowner
FROM pg_tables 
WHERE schemaname IN ('auth', 'storage', 'realtime', 'graphql_public', 'information_schema', 'pg_catalog')
ORDER BY schemaname, tablename;

-- ========================================================================
-- 9. RESET SESSION
-- ========================================================================

-- Re-enable triggers
SET session_replication_role = DEFAULT;

-- Commit all changes
COMMIT;

-- ========================================================================
-- 10. SUCCESS MESSAGE
-- ========================================================================

DO $$
BEGIN
    RAISE NOTICE 'Application cleanup completed successfully!';
    RAISE NOTICE 'Supabase system tables preserved.';
    RAISE NOTICE 'You can now run the corrected supabase_schema.sql to recreate your timecard application.';
END $$;
