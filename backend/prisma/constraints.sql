-- Database constraints for the time clock database
-- Run this file after indexes.sql to add CHECK constraints and other database-level validations

-- ========================================================================
-- RESTAURANT_SETTINGS CONSTRAINTS
-- ========================================================================

-- Add CHECK constraint for automatic_clock_out time range
ALTER TABLE restaurant_settings 
ADD CONSTRAINT chk_automatic_clock_out_time 
CHECK (automatic_clock_out BETWEEN '00:00:00' AND '23:59:59');

-- Add CHECK constraint for continuous_length range
ALTER TABLE restaurant_settings 
ADD CONSTRAINT chk_continuous_length_range 
CHECK (continuous_length BETWEEN 1 AND 999);

-- Add CHECK constraint for bi_monthly_start_date range
ALTER TABLE restaurant_settings 
ADD CONSTRAINT chk_bi_monthly_start_date_range 
CHECK (bi_monthly_start_date BETWEEN 1 AND 28);

-- Add CHECK constraint for bi_monthly_end_date range
ALTER TABLE restaurant_settings 
ADD CONSTRAINT chk_bi_monthly_end_date_range 
CHECK (bi_monthly_end_date BETWEEN 1 AND 28);

-- ========================================================================
-- LABOR_GROUPS CONSTRAINTS
-- ========================================================================

-- Add CHECK constraint for labor_group_number range
ALTER TABLE labor_groups 
ADD CONSTRAINT chk_labor_group_number_range 
CHECK (labor_group_number BETWEEN 1 AND 20);

-- ========================================================================
-- SKILLS CONSTRAINTS
-- ========================================================================

-- Add CHECK constraint for skill_number range
ALTER TABLE skills 
ADD CONSTRAINT chk_skill_number_range 
CHECK (skill_number BETWEEN 1 AND 20);

-- ========================================================================
-- TERMINATION_REASONS CONSTRAINTS
-- ========================================================================

-- Add CHECK constraint for termination_reason_number range
ALTER TABLE termination_reasons 
ADD CONSTRAINT chk_termination_reason_number_range 
CHECK (termination_reason_number BETWEEN 1 AND 20);

-- ========================================================================
-- JOBS CONSTRAINTS
-- ========================================================================

-- Add CHECK constraint for job_number range
ALTER TABLE jobs 
ADD CONSTRAINT chk_job_number_range 
CHECK (job_number BETWEEN 1 AND 64);

-- Add CHECK constraint for labor_group_number range in jobs
ALTER TABLE jobs 
ADD CONSTRAINT chk_jobs_labor_group_number_range 
CHECK (labor_group_number BETWEEN 1 AND 20);

-- Add CHECK constraint for overtime_warning_hours range
ALTER TABLE jobs 
ADD CONSTRAINT chk_overtime_warning_hours_range 
CHECK (overtime_warning_hours BETWEEN 0 AND 999);

-- Add CHECK constraint for grace_periods_early_in range
ALTER TABLE jobs 
ADD CONSTRAINT chk_grace_periods_early_in_range 
CHECK (grace_periods_early_in BETWEEN 0 AND 999);

-- Add CHECK constraint for grace_periods_early_out range
ALTER TABLE jobs 
ADD CONSTRAINT chk_grace_periods_early_out_range 
CHECK (grace_periods_early_out BETWEEN 0 AND 999);

-- Add CHECK constraint for grace_periods_late_in range
ALTER TABLE jobs 
ADD CONSTRAINT chk_grace_periods_late_in_range 
CHECK (grace_periods_late_in BETWEEN 0 AND 999);

-- Add CHECK constraint for grace_periods_late_out range
ALTER TABLE jobs 
ADD CONSTRAINT chk_grace_periods_late_out_range 
CHECK (grace_periods_late_out BETWEEN 0 AND 999);

-- Add CHECK constraint for break1_duration range
ALTER TABLE jobs 
ADD CONSTRAINT chk_break1_duration_range 
CHECK (break1_duration BETWEEN 0 AND 999);

-- Add CHECK constraint for break2_duration range
ALTER TABLE jobs 
ADD CONSTRAINT chk_break2_duration_range 
CHECK (break2_duration BETWEEN 0 AND 999);

-- Add CHECK constraint for break1_required range
ALTER TABLE jobs 
ADD CONSTRAINT chk_break1_required_range 
CHECK (break1_required BETWEEN 0 AND 999);

-- Add CHECK constraint for break2_required range
ALTER TABLE jobs 
ADD CONSTRAINT chk_break2_required_range 
CHECK (break2_required BETWEEN 0 AND 999);

-- Add CHECK constraint for break1_after range
ALTER TABLE jobs 
ADD CONSTRAINT chk_break1_after_range 
CHECK (break1_after BETWEEN 0 AND 999);

-- Add CHECK constraint for break2_after range
ALTER TABLE jobs 
ADD CONSTRAINT chk_break2_after_range 
CHECK (break2_after BETWEEN 0 AND 999);

-- ========================================================================
-- EMPLOYEES CONSTRAINTS
-- ========================================================================

-- Add CHECK constraint for access_code format (4 digits)
ALTER TABLE employees 
ADD CONSTRAINT chk_access_code_format 
CHECK (access_code IS NULL OR access_code ~ '^[0-9]{4}$');

-- Add CHECK constraint for w4_allowances range
ALTER TABLE employees 
ADD CONSTRAINT chk_w4_allowances_range 
CHECK (w4_allowances >= 0);

-- ========================================================================
-- USERS CONSTRAINTS
-- ========================================================================

-- Add CHECK constraint for email format
ALTER TABLE users 
ADD CONSTRAINT chk_user_email_format 
CHECK (user_email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'); 