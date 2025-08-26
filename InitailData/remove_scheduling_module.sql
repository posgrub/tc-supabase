-- ========================================================================
-- REMOVE SCHEDULING MODULE
-- This script safely removes all scheduling-related objects added by Supa_schedule.sql
-- WARNING: This will permanently delete all scheduling data!
-- ========================================================================

-- Start transaction for safety
BEGIN;

-- ========================================================================
-- 1) Remove triggers first (to avoid constraint violations)
-- ========================================================================

-- Remove schedule shift triggers
DROP TRIGGER IF EXISTS schedule_shifts_compute_minutes_bi ON schedule_shifts;
DROP TRIGGER IF EXISTS schedule_shifts_ai_recompute ON schedule_shifts;
DROP TRIGGER IF EXISTS schedule_shifts_au_recompute ON schedule_shifts;
DROP TRIGGER IF EXISTS schedule_shifts_ad_recompute ON schedule_shifts;
DROP TRIGGER IF EXISTS schedule_shifts_validate_bi ON schedule_shifts;

-- Remove table update triggers
DROP TRIGGER IF EXISTS schedule_enforcement_settings_touch_upd ON schedule_enforcement_settings;
DROP TRIGGER IF EXISTS employee_scheduling_prefs_touch_upd ON employee_scheduling_prefs;
DROP TRIGGER IF EXISTS employee_availability_touch_upd ON employee_availability;
DROP TRIGGER IF EXISTS schedule_templates_touch_upd ON schedule_templates;
DROP TRIGGER IF EXISTS schedules_touch_upd ON schedules;
DROP TRIGGER IF EXISTS schedule_rows_touch_upd ON schedule_rows;
DROP TRIGGER IF EXISTS schedule_shifts_touch_upd ON schedule_shifts;

-- ========================================================================
-- 2) Remove views
-- ========================================================================
DROP VIEW IF EXISTS v_schedule_labor_model;

-- ========================================================================
-- 3) Remove functions
-- ========================================================================
DROP FUNCTION IF EXISTS schedule_shift_compute_minutes();
DROP FUNCTION IF EXISTS schedule_row_recompute_totals(BIGINT);
DROP FUNCTION IF EXISTS trg_schedule_shifts_aiud_recompute();
DROP FUNCTION IF EXISTS trg_schedule_shifts_ad_recompute();
DROP FUNCTION IF EXISTS schedule_shift_validations();
DROP FUNCTION IF EXISTS employee_rate_for_job(INT, INT);
DROP FUNCTION IF EXISTS get_job_shortcuts(INT);
DROP FUNCTION IF EXISTS clone_schedule(BIGINT, DATE, DATE, TEXT);
DROP FUNCTION IF EXISTS create_shift_from_shortcut(BIGINT, DATE, INT, INT);

-- ========================================================================
-- 4) Remove helper functions
-- ========================================================================
DROP FUNCTION IF EXISTS trg_touch_updated_at();

-- ========================================================================
-- 5) Remove indexes
-- ========================================================================
DROP INDEX IF EXISTS idx_employee_availability_emp_day;
DROP INDEX IF EXISTS idx_template_shifts_template_day;
DROP INDEX IF EXISTS idx_schedules_restaurant_dates;
DROP INDEX IF EXISTS idx_projected_sales_sched_date;
DROP INDEX IF EXISTS idx_schedule_rows_sched;
DROP INDEX IF EXISTS idx_schedule_shifts_row_day;
DROP INDEX IF EXISTS idx_sched_rows_employee;
DROP INDEX IF EXISTS idx_sched_shifts_jobs;
DROP INDEX IF EXISTS idx_sched_proj_sales_sid;
DROP INDEX IF EXISTS idx_schedule_shifts_employee_date;
DROP INDEX IF EXISTS idx_schedule_enforcement_restaurant;
DROP INDEX IF EXISTS idx_employee_scheduling_prefs_employee;
DROP INDEX IF EXISTS idx_schedule_templates_restaurant;

-- ========================================================================
-- 6) Remove foreign key constraints (if they exist)
-- ========================================================================
DO $$
BEGIN
    -- Remove schedule_id foreign key from time_cards if it exists
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_name = 'time_cards' 
        AND constraint_type = 'FOREIGN KEY'
        AND constraint_name = 'fk_time_cards_schedule_id'
    ) THEN
        ALTER TABLE time_cards DROP CONSTRAINT fk_time_cards_schedule_id;
    END IF;
END$$;

-- ========================================================================
-- 7) Remove scheduling permissions from user_restaurant_access
-- ========================================================================
DO $$
BEGIN
    -- Remove scheduling columns if they exist
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'user_restaurant_access' 
        AND column_name = 'can_view_schedules'
    ) THEN
        ALTER TABLE user_restaurant_access 
        DROP COLUMN IF EXISTS can_view_schedules,
        DROP COLUMN IF EXISTS can_edit_schedules,
        DROP COLUMN IF EXISTS can_print_schedules,
        DROP COLUMN IF EXISTS can_approve_clocks;
    END IF;
END$$;

-- ========================================================================
-- 8) Drop tables in reverse dependency order
-- ========================================================================

-- Drop schedule shifts first (depends on schedule_rows and jobs)
DROP TABLE IF EXISTS schedule_shifts CASCADE;

-- Drop schedule rows (depends on schedules and employees)
DROP TABLE IF EXISTS schedule_rows CASCADE;

-- Drop projected sales (depends on schedules)
DROP TABLE IF EXISTS schedule_projected_sales CASCADE;

-- Drop schedule jobs junction table (depends on schedules and jobs)
DROP TABLE IF EXISTS schedule_jobs CASCADE;

-- Drop schedules (depends on restaurants and employees)
DROP TABLE IF EXISTS schedules CASCADE;

-- Drop template shifts (depends on schedule_templates and jobs)
DROP TABLE IF EXISTS schedule_template_shifts CASCADE;

-- Drop schedule templates (depends on restaurants and employees)
DROP TABLE IF EXISTS schedule_templates CASCADE;

-- Drop employee availability (depends on employees)
DROP TABLE IF EXISTS employee_availability CASCADE;

-- Drop employee scheduling preferences (depends on employees)
DROP TABLE IF EXISTS employee_scheduling_prefs CASCADE;

-- Drop schedule enforcement settings (depends on restaurants)
DROP TABLE IF EXISTS schedule_enforcement_settings CASCADE;

-- ========================================================================
-- 9) Remove custom enum types
-- ========================================================================
DO $$
BEGIN
    -- Remove schedule_status enum if it exists
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'schedule_status') THEN
        DROP TYPE schedule_status CASCADE;
    END IF;
    
    -- Remove schedule_row_status enum if it exists
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'schedule_row_status') THEN
        DROP TYPE schedule_row_status CASCADE;
    END IF;
END$$;

-- ========================================================================
-- 10) Verification and cleanup
-- ========================================================================

-- Check if any scheduling objects remain
DO $$
DECLARE
    remaining_objects INTEGER;
BEGIN
    SELECT COUNT(*) INTO remaining_objects
    FROM (
        SELECT 'table' as type, tablename as name FROM pg_tables WHERE schemaname = 'public' AND tablename LIKE '%schedule%'
        UNION ALL
        SELECT 'function' as type, proname as name FROM pg_proc p JOIN pg_namespace n ON p.pronamespace = n.oid WHERE n.nspname = 'public' AND proname LIKE '%schedule%'
        UNION ALL
        SELECT 'type' as type, typname as name FROM pg_type t JOIN pg_namespace n ON t.typnamespace = n.oid WHERE n.nspname = 'public' AND typname LIKE '%schedule%'
        UNION ALL
        SELECT 'index' as type, indexname as name FROM pg_indexes WHERE schemaname = 'public' AND indexname LIKE '%schedule%'
    ) remaining;
    
    IF remaining_objects > 0 THEN
        RAISE NOTICE 'Warning: % scheduling-related objects still exist. Check manually.', remaining_objects;
    ELSE
        RAISE NOTICE 'All scheduling module objects have been successfully removed.';
    END IF;
END$$;

-- ========================================================================
-- 11) Final verification
-- ========================================================================
-- List any remaining objects that might be related to scheduling
SELECT 
    'Remaining objects to check manually:' as message,
    schemaname,
    tablename as object_name,
    'table' as object_type
FROM pg_tables 
WHERE schemaname = 'public' 
    AND (tablename LIKE '%schedule%' OR tablename LIKE '%shift%' OR tablename LIKE '%template%')
UNION ALL
SELECT 
    'Remaining objects to check manually:' as message,
    n.nspname as schemaname,
    p.proname as object_name,
    'function' as object_type
FROM pg_proc p 
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public' 
    AND (p.proname LIKE '%schedule%' OR p.proname LIKE '%shift%' OR p.proname LIKE '%template%');

-- Commit the transaction
COMMIT;

-- ========================================================================
-- REMOVAL COMPLETE
-- ========================================================================
-- The scheduling module has been completely removed from your database.
-- 
-- What was removed:
-- - All scheduling tables (schedules, shifts, templates, etc.)
-- - All scheduling functions and triggers
-- - All scheduling indexes and constraints
-- - All scheduling enum types
-- - All scheduling permissions from user_restaurant_access
-- 
-- Your original TC-Supabase schema remains intact.
-- ========================================================================
