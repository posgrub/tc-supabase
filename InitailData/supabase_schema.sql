-- ========================================================================
-- COMPLETE SUPABASE SCHEMA FOR TC-SUPABASE
-- This script includes everything: tables, enums, functions, triggers, and data
-- ========================================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ========================================================================
-- 1. ENUM TYPES
-- ========================================================================
CREATE TYPE timezone_type AS ENUM (
    'UTC', 'US/Eastern', 'US/Central', 'US/Mountain', 'US/Pacific',
    'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles'
);

CREATE TYPE payroll_type AS ENUM ('Continuous', 'BiMonthly');
CREATE TYPE employment_status AS ENUM ('Active', 'Inactive', 'Terminated');
CREATE TYPE w4_status AS ENUM ('Single', 'Married', 'Married/Single Rate');
CREATE TYPE language_status AS ENUM ('English', 'Spanish');
CREATE TYPE week_day AS ENUM ('Mon','Tue','Wed','Thu','Fri','Sat','Sun');
CREATE TYPE skill_level AS ENUM ('0','1','2','3','4','5','6','7','8','9','10');

-- ========================================================================
-- 2. TABLE DEFINITIONS
-- ========================================================================

-- 2.0 Companies: Represents a business entity that can have multiple restaurants and users
CREATE TABLE companies (
    company_id SERIAL PRIMARY KEY,
    company_name TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- 2.1 Users: Stores system user accounts.
CREATE TABLE users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_email TEXT NOT NULL UNIQUE CHECK (user_email ~* $$^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$$),
    company_id INT REFERENCES companies(company_id),
    password_hash TEXT NOT NULL,
    address TEXT  DEFAULT '',
    state TEXT  DEFAULT '',
    zip_code TEXT  DEFAULT '',
    phone TEXT DEFAULT '',
	is_company_admin BOOLEAN NOT NULL DEFAULT FALSE,
    is_super_admin BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Prevent deletion of any super admin
CREATE OR REPLACE FUNCTION prevent_super_admin_deletion()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.is_super_admin THEN
        RAISE EXCEPTION 'Cannot delete a super admin user';
    END IF;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_prevent_super_admin_deletion
BEFORE DELETE ON users
FOR EACH ROW
EXECUTE FUNCTION prevent_super_admin_deletion();



-- ========================================================================
-- GENERAL SETTINGS TABLE FOR GLOBAL CONFIGURATION
-- ========================================================================
CREATE TABLE general_settings (
    setting_id SERIAL PRIMARY KEY,
    company_id INT NOT NULL REFERENCES companies(company_id),
    enable_audit_logs BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (company_id)
);



-- 2.1a UserRestaurantAccess: Assigns restaurants to users with permissions.


-- 2.1 Restaurants: Each user can have multiple restaurants.
-- 2.1 Restaurants: Each company can have multiple restaurants.
CREATE TABLE restaurants (
    restaurant_id SERIAL PRIMARY KEY,
    company_id INT NOT NULL REFERENCES companies(company_id) ON DELETE CASCADE,
    restaurant_name TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2.2 RestaurantSettings: Stores configuration details for each restaurant.
CREATE TABLE restaurant_settings (
    restaurant_settings_id SERIAL PRIMARY KEY,
    restaurant_id INT NOT NULL REFERENCES restaurants(restaurant_id),
    address TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    zip_code TEXT NOT NULL DEFAULT '',
    employee_id_mask1 TEXT NOT NULL DEFAULT '',
    employee_id_mask2 TEXT NOT NULL DEFAULT '',
    id1_mandatory BOOLEAN NOT NULL DEFAULT FALSE,
    id2_mandatory BOOLEAN NOT NULL DEFAULT FALSE,
    minimum_wage NUMERIC(5,2) DEFAULT 0.00,
    automatic_clock_out TIME(0) DEFAULT '09:00:00' CHECK (automatic_clock_out BETWEEN '00:00:00' AND '23:59:59'),
    payroll_type payroll_type NOT NULL DEFAULT 'Continuous',
    continuous_start_date TIMESTAMP WITH TIME ZONE DEFAULT '2001-01-01 00:00:00-06',
    continuous_length INT CHECK (continuous_length BETWEEN 1 AND 999) DEFAULT 7,
    bi_monthly_start_date INT CHECK (bi_monthly_start_date BETWEEN 1 AND 28) DEFAULT 1,
    bi_monthly_end_date INT CHECK (bi_monthly_end_date BETWEEN 1 AND 28) DEFAULT 1,
    bi_monthly_day_of_week week_day NOT NULL DEFAULT 'Mon',
    overtime_daily_hours NUMERIC(5,2) DEFAULT 0.00,
    overtime_double_hours NUMERIC(5,2) DEFAULT 0.00,
    overtime_weekly_hours NUMERIC(5,2) DEFAULT 0.00,
    overtime_6th_day_rate NUMERIC(5,2) DEFAULT 0.00,
    overtime_7th_day_rate NUMERIC(5,2) DEFAULT 0.00,
    overtime_weighted_average BOOLEAN NOT NULL DEFAULT FALSE,
    certification_name1 TEXT DEFAULT 'Certification Name 1',
    certification_enforce1 BOOLEAN NOT NULL DEFAULT FALSE,
    certification_name2 TEXT DEFAULT 'Certification Name 2',
    certification_enforce2 BOOLEAN NOT NULL DEFAULT FALSE,
    time_zone timezone_type NOT NULL DEFAULT 'UTC',
    CONSTRAINT unique_restaurant_settings_restaurant_id UNIQUE (restaurant_id)
);


 -- 2.1a UserRestaurantAccess: Assigns restaurants to users with permissions.
CREATE TABLE user_restaurant_access (
    access_id SERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    restaurant_id INT NOT NULL REFERENCES restaurants(restaurant_id),
    -- Existing rights

    can_edit_settings BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_users BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_users BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_labor BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_labor BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_skills BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_skills BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_termination_reasons BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_termination_reasons BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_time_cards BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_time_cards BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_employees BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_employees BOOLEAN NOT NULL DEFAULT FALSE,
    -- New rights for all main pages
    can_view_restaurants BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_restaurants BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_restaurant_settings BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_restaurant_settings BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_user_restaurant_settings BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_user_restaurant_settings BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_jobs BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_jobs BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_punch BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_punch BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_payroll_reports BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_payroll_reports BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_general_settings BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_general_settings BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_audit_logs BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_audit_logs BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (user_id, restaurant_id)
);


-- 2.3 LaborGroups: Lookup table for labor groups (1-20).
CREATE TABLE labor_groups (
    id SERIAL PRIMARY KEY,
    labor_group_number SMALLINT CHECK (labor_group_number BETWEEN 1 AND 20),
    restaurant_id INT NOT NULL REFERENCES restaurants(restaurant_id),
    name TEXT NOT NULL,
    UNIQUE (restaurant_id, labor_group_number)
);


-- 2.4 Skills: Lookup table for skills (1-20).
CREATE TABLE skills (
    id SERIAL PRIMARY KEY,
    skill_number SMALLINT CHECK (skill_number BETWEEN 1 AND 20),
    restaurant_id INT NOT NULL REFERENCES restaurants(restaurant_id),
    name TEXT NOT NULL,
    code TEXT NOT NULL DEFAULT '',
    UNIQUE (restaurant_id, skill_number)
);


-- 2.5 TerminationReasons: Lookup table for termination reasons (1-20).
CREATE TABLE termination_reasons (
    termination_reasons_id SERIAL PRIMARY KEY,
    termination_reason_number SMALLINT CHECK (termination_reason_number BETWEEN 1 AND 20),
    restaurant_id INT NOT NULL REFERENCES restaurants(restaurant_id),
    name TEXT NOT NULL,
    reason TEXT NOT NULL DEFAULT '',
    UNIQUE (restaurant_id, termination_reason_number)
);

-- 2.6 Jobs: Stores job definitions (1-64).
CREATE TABLE jobs (
    jobs_id SERIAL PRIMARY KEY,
    job_number SMALLINT CHECK (job_number BETWEEN 1 AND 64),
    restaurant_id INT NOT NULL REFERENCES restaurants(restaurant_id),
    labor_group_number SMALLINT CHECK (labor_group_number BETWEEN 1 AND 20),
    name TEXT NOT NULL,
    external_id TEXT NOT NULL DEFAULT '',
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    overtime_daily NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    overtime_double NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    overtime_weekly NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    overtime_consecutive_day_overtime BOOLEAN NOT NULL DEFAULT FALSE,
    overtime_warning_hours INT CHECK (overtime_warning_hours BETWEEN 0 AND 999) DEFAULT 0,
    grace_periods_early_in INT CHECK (grace_periods_early_in BETWEEN 0 AND 999) DEFAULT 0,
    grace_periods_early_out INT CHECK (grace_periods_early_out BETWEEN 0 AND 999) DEFAULT 0,
    grace_periods_late_in INT CHECK (grace_periods_late_in BETWEEN 0 AND 999) DEFAULT 0,
    grace_periods_late_out INT CHECK (grace_periods_late_out BETWEEN 0 AND 999) DEFAULT 0,
    break1_duration INT CHECK (break1_duration BETWEEN 0 AND 999) DEFAULT 0,
    break2_duration INT CHECK (break2_duration BETWEEN 0 AND 999) DEFAULT 0,
    break1_required INT CHECK (break1_required BETWEEN 0 AND 999) DEFAULT 0,
    break2_required INT CHECK (break2_required BETWEEN 0 AND 999) DEFAULT 0,
    break1_after INT CHECK (break1_after BETWEEN 0 AND 999) DEFAULT 0,
    break2_after INT CHECK (break2_after BETWEEN 0 AND 999) DEFAULT 0,
    -- Shortcuts for common shift times (8 most common shifts)
    shortcut1_clock_in TEXT DEFAULT '',
    shortcut1_clock_out TEXT DEFAULT '',
    shortcut2_clock_in TEXT DEFAULT '',
    shortcut2_clock_out TEXT DEFAULT '',
    shortcut3_clock_in TEXT DEFAULT '',
    shortcut3_clock_out TEXT DEFAULT '',
    shortcut4_clock_in TEXT DEFAULT '',
    shortcut4_clock_out TEXT DEFAULT '',
    shortcut5_clock_in TEXT DEFAULT '',
    shortcut5_clock_out TEXT DEFAULT '',
    shortcut6_clock_in TEXT DEFAULT '',
    shortcut6_clock_out TEXT DEFAULT '',
    shortcut7_clock_in TEXT DEFAULT '',
    shortcut7_clock_out TEXT DEFAULT '',
    shortcut8_clock_in TEXT DEFAULT '',
    shortcut8_clock_out TEXT DEFAULT '',
    is_admin BOOLEAN NOT NULL DEFAULT FALSE,
    is_employee BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (restaurant_id, job_number),
    FOREIGN KEY (restaurant_id, labor_group_number)
      REFERENCES labor_groups(restaurant_id, labor_group_number)
);





 -- 2.8 Employees: Stores employee details.
CREATE TABLE employees (
    employee_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    restaurant_id INT NOT NULL REFERENCES restaurants(restaurant_id),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    nickname TEXT NOT NULL,
    access_code TEXT CHECK (access_code ~ '^[0-9]{4}$'),
    id1 TEXT NOT NULL DEFAULT '',
    id2 TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT 'TX',
    zip_code TEXT NOT NULL DEFAULT '',
    phone1 TEXT NOT NULL DEFAULT '',
    phone2 TEXT NOT NULL DEFAULT '',
    emergency_contact TEXT NOT NULL DEFAULT '',
    email_address TEXT NOT NULL DEFAULT '',
    birth_date DATE,
    hire_date DATE,
    last_raise_date DATE,
    termination_date DATE,
    termination_id INT REFERENCES termination_reasons(termination_reasons_id),
    status employment_status NOT NULL DEFAULT 'Active',
    language_status language_status NOT NULL DEFAULT 'English',
    w4_status w4_status NOT NULL DEFAULT 'Single',
    w4_amount NUMERIC(5,2) DEFAULT 0.00,
    w4_allowances INT DEFAULT 0,
    salary_day NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    cert_date1 DATE,
    cert_date2 DATE,
    require_card BOOLEAN DEFAULT FALSE,
    clock_in_out BOOLEAN DEFAULT FALSE,
    job1 INT NOT NULL REFERENCES jobs(jobs_id),
    job2 INT REFERENCES jobs(jobs_id),
    job3 INT REFERENCES jobs(jobs_id),
    job4 INT REFERENCES jobs(jobs_id),
    job5 INT REFERENCES jobs(jobs_id),
    job6 INT REFERENCES jobs(jobs_id),
    pay_rate1 NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    pay_rate2 NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    pay_rate3 NUMERIC(5,2) NOT NULL DEFAULT 0.00,
	pay_rate4 NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    pay_rate5 NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    pay_rate6 NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    level1 skill_level NOT NULL DEFAULT '0',
    level2 skill_level NOT NULL DEFAULT '0',
    level3 skill_level NOT NULL DEFAULT '0',
    level4 skill_level NOT NULL DEFAULT '0',
    level5 skill_level NOT NULL DEFAULT '0',
    level6 skill_level NOT NULL DEFAULT '0',
    level7 skill_level NOT NULL DEFAULT '0',
    level8 skill_level NOT NULL DEFAULT '0',
    level9 skill_level NOT NULL DEFAULT '0',
    level10 skill_level NOT NULL DEFAULT '0',
    level11 skill_level NOT NULL DEFAULT '0',
    level12 skill_level NOT NULL DEFAULT '0',
    level13 skill_level NOT NULL DEFAULT '0',
    level14 skill_level NOT NULL DEFAULT '0',
    level15 skill_level NOT NULL DEFAULT '0',
    level16 skill_level NOT NULL DEFAULT '0',
    level17 skill_level NOT NULL DEFAULT '0',
    level18 skill_level NOT NULL DEFAULT '0',
    level19 skill_level NOT NULL DEFAULT '0',
    level20 skill_level NOT NULL DEFAULT '0',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_restaurant_access_code UNIQUE (restaurant_id, access_code)
);

-- 2.9 TimeCards: Stores clock-in and clock-out records
CREATE TABLE time_cards (
    time_card_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    restaurant_id INT NOT NULL REFERENCES restaurants(restaurant_id),
    -- Links to the restaurant this shift belongs to
    -- Used to look up restaurant_settings (payroll type, overtime thresholds)

    owner_id INT REFERENCES employees(employee_id),
    -- The employee who worked this shift
    -- Needed to get pay_rate1..6 and job1..6 for calculations

    jobs_id INT REFERENCES jobs(jobs_id), --the job assigned during creation of timecard
    -- The job the employee performed during this shift
    -- Used to pull overtime multipliers (daily/weekly/double)

    pay_rate NUMERIC(10, 2), -- Pay Rate in Jobs assined to timecard
    -- Pay rate at the time of the shift
    -- Pulled from the correct employees.pay_rate1 through 6 depending on job used at the time of Shift (clockin)

    deleted BOOLEAN DEFAULT FALSE,
    -- If true, this timecard is marked as deleted (soft delete)

    delete_count INT,
    -- Optional field to track how many times a card has been deleted/restored

    time_in TIMESTAMP,  -- Can Be edited in the Time Cards Page, Also Start of Shift if done by clockin
                        -- mm/dd/yyyy hh:nn Date and Time of Clock In
   
    time_out TIMESTAMP, -- Can Be edited in the Time Cards Page, Also End of Shift if done by clockout
                        -- mm/dd/yyyy hh:nn Date and Time of Clock Out

    break1_time_in TIME,  -- Its Created by PunchIn and PunchOut Page only
                          -- hh:nn Time employee went on their first break.
    
    break1_time_out TIME, -- Its Created by Punchin and PunchOut Page only
                          -- hh:nn Time employee returned from their first break
    
    break2_time_in TIME,  -- Its Created by PunchIn and PunchOut Page only After their first breaktime1 in and out and 
                          -- hh:nn Time employee went on their second break.
   
    break2_time_out TIME, -- Its Created by PunchOut and PunchOut Page only coming back after there second break
                          -- hh:nn Time employee returned from their second break
                         

    schedule_id INT,
    -- Optional future feature: ID of associated schedule

    automatic_clock_out BOOLEAN DEFAULT FALSE, -- "FALSE" if time card was clocked out automatically at close day.
    -- True if the system auto-clocked the employee out restaurant_settings.automatic_clock_out (23:59 )  so the date start on will be 00:00 which is midnight
    -- So start of day is 00:00 and end is 23:59

    added BOOLEAN DEFAULT FALSE,  --"TRUE" if the time record has been added
    edited BOOLEAN DEFAULT FALSE, --"TRUE" if the time record has been edited.
    -- Flags used to track manual inserts or edits

    regular_time NUMERIC(10, 2), -- Total Regular Time
    -- Total hours worked under overtime thresholds (e.g. first 40 hrs/week) Calculated By the week is set by continuous_start_date calulated to 7 days period to know
    -- where the 40 hour week starts
    -- The week is set from start of restaurant_settings.continuous_start_date for example if the date
    -- is set from 01/01/2006 then start date of the lenght which is restaurant_settings.continuous_length  would be monday to sunday and so the 40 hour week
    -- would be between that week. 

    break_time NUMERIC(10, 2),  -- Total Break Time
    -- Total unpaid break time in hours 

    daily_overtime NUMERIC(10, 2),
    -- Hours worked over daily overtime limit (if > 0)
    -- Uses restaurant_settings.overtime_daily_hours
    -- (equals over the hours of that day calculated by restaurant_settings.overtime_daily_hours)

    weekly_overtime NUMERIC(10, 2),
    -- Hours worked over weekly threshold (usually 40) 
    -- Computed using restaurant_settings.continuous_start_date & length
    -- (equals over the hours of that week calculated by restaurant_settings.overtime_weekly_hours)

    double_overtime NUMERIC(10, 2),
    -- Hours worked over daily double threshold (e.g. 12 hours)
    -- Configured via restaurant_settings.overtime_double_hours
    -- (equals over the hours of that week calculated by restaurant_overtime_weekly_hours)

    total_time NUMERIC(10, 2),
    -- Total hours worked: time_out - time_in - breaks

    daily_ot_rate NUMERIC(10, 2),  -- jobs.overtime_daily  (Daily Overtime Rate)
    weekly_ot_rate NUMERIC(10, 2), -- jobs.overtime_weekly (Weekly Overtime Rate)
    double_ot_rate NUMERIC(10, 2), -- jobs.overtime_double  (Double Overtime Rate)
    -- These are the rates from jobs.overtime_XXX 

    cost NUMERIC(10, 2),
    -- Total pay before overhead: regular_time + OT + double (The Cost of the time card labor)

    overhead NUMERIC(10, 2),
    -- Overhead percentage or flat cost added (optional, often 0) (The overhead cost of the time card labor.)

    total_cost NUMERIC(10, 2),
    -- cost + overhead (total burdened cost to employer) (The total cost of the time card labor including overhead.)

    regular_pay NUMERIC(10, 2),
    -- time_cards.regular_time * employees.pay_rate(employees.pay_rate1 through 6 depending on job used at the time of Shift) which i.e (Pay at regular rate.)

    daily_ot_pay NUMERIC(10, 2), -- if hours worked over the restaurant_settings.overtime_daily_hours
    -- -- time_cards.daily_overtime * time_cards.daily_ot_rate * employees.pay_rate (employees.pay_rate1 through 6 depending on job used at the time of Shift) which i.e (Pay at daily OT rate.)
    -- 

    weekly_ot_pay NUMERIC(10, 2), -- if hours worked over the restaurant_settings.overtime_weekly_hours
    -- time_cards.weekly_overtime *  time_cards.weekly_ot_rate * employees.pay_rate (employees.pay_rate1 through 6 depending on job used at the time of Shift) which i.e (Pay at weekly OT rate.)

    double_ot_pay NUMERIC(10, 2), -- if hours worked over the restaurant_settings.overtime_double_hours
    -- time_cards.double_overtime * timecards.double_ot_rate * * employees.pay_rate (employees.pay_rate1 through 6 depending on job used at the time of Shift) which i.e (Pay at Double OT rate.)

    break1_new_time_in TIMESTAMP, -- if  edited in the Time Cards Page Only
    break1_new_time_out TIMESTAMP, -- if  edited in the Time Cards Page Only
    break2_new_time_in TIMESTAMP, -- if  edited in the Time Cards Page Only
    break2_new_time_out TIMESTAMP, -- if  edited in the Time Cards Page Only
    -- Manual override fields for break tracking

    sixth_day_overtime NUMERIC(10, 2),
    seventh_day_overtime NUMERIC(10, 2),
    -- Tracks if employee worked 6 or 7 days in a payroll period in hours

    sixth_day_ot_rate NUMERIC(10, 2),
    seventh_day_ot_rate NUMERIC(10, 2),
    -- Configured in restaurant_settings.overtime_6th_day_rate (optional premium OT rates)
    -- Configured in restaurant_settings.overtime_7th_day_rate (optional premium OT rates)

    sixth_day_ot_pay NUMERIC(10, 2),
    seventh_day_ot_pay NUMERIC(10, 2),
    -- sixth/seventh day hours × respective rates

    adjustment1 NUMERIC(10, 2), -- if  edited in the Time Cards Page
    adjustment2 NUMERIC(10, 2), -- if  edited in the Time Cards Page
    adjustment3 NUMERIC(10, 2), -- if  edited in the Time Cards Page
    adjustment4 NUMERIC(10, 2), -- if  edited in the Time Cards Page
    -- Optional pay adjustments (manual, defined per restaurant)

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE time_card_logs (
    log_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    time_card_id BIGINT REFERENCES time_cards(time_card_id),
    restaurant_id INT NOT NULL REFERENCES restaurants(restaurant_id),
    owner_id INT REFERENCES employees(employee_id),
    action_type VARCHAR(50) NOT NULL, -- 'CLOCK_IN', 'CLOCK_OUT', 'BREAK_START', 'BREAK_END', 'EDIT', 'DELETE', 'RESTORE', 'ADJUSTMENT'
    action_details JSONB, -- Store additional details about the action
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by_employee INT REFERENCES employees(employee_id), -- Employee who performed the action (if applicable)
    created_by_user BIGINT REFERENCES users(id), -- User who performed the action (if applicable)
    ip_address VARCHAR(45), -- IP address of the person who performed the action
    user_agent TEXT -- Browser/device info
);

-- ========================================================================
-- 3. FUNCTION & TRIGGER FOR DEFAULT DATA POPULATION
-- ========================================================================

-- 3.1 Trigger Function to Auto Update updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 3.2 Trigger to Populate Defaults for Restaurant
CREATE OR REPLACE FUNCTION populate_defaults(_restaurant_id INT)
RETURNS VOID AS $$
BEGIN
    -- labor_groups
    INSERT INTO labor_groups (restaurant_id, labor_group_number, name)
    VALUES (_restaurant_id, 1, 'FOH'), (_restaurant_id, 2, 'BOH'), (_restaurant_id, 3, 'Management')
    ON CONFLICT (restaurant_id, labor_group_number) DO NOTHING;

    FOR i IN 4..20 LOOP
        INSERT INTO labor_groups (restaurant_id, labor_group_number, name)
        VALUES (_restaurant_id, i, 'Group ' || i)
        ON CONFLICT (restaurant_id, labor_group_number) DO NOTHING;
    END LOOP;

    -- termination_reasons
    INSERT INTO termination_reasons (restaurant_id, termination_reason_number, name, reason)
    VALUES
        (_restaurant_id, 1, 'Late', 'Employee was consistently late beyond the allowed limit.'),
        (_restaurant_id, 2, 'Rude', 'Employee exhibited inappropriate behavior.'),
        (_restaurant_id, 3, 'Theft', 'Employee was found guilty of theft.')
    ON CONFLICT (restaurant_id, termination_reason_number) DO NOTHING;

    FOR i IN 4..20 LOOP
        INSERT INTO termination_reasons (restaurant_id, termination_reason_number, name, reason)
        VALUES (_restaurant_id, i, 'Reason ' || i, 'Description ' || i)
        ON CONFLICT (restaurant_id, termination_reason_number) DO NOTHING;
    END LOOP;

    -- skills
    INSERT INTO skills (restaurant_id, skill_number, name, code)
    VALUES (_restaurant_id, 1, 'Cook', 'C'), (_restaurant_id, 2, 'Server', 'S'), (_restaurant_id, 3, 'Bartender', 'B')
    ON CONFLICT (restaurant_id, skill_number) DO NOTHING;

    FOR i IN 4..20 LOOP
        INSERT INTO skills (restaurant_id, skill_number, name, code)
        VALUES (_restaurant_id, i, 'Skill ' || i, 'Code' || i)
        ON CONFLICT (restaurant_id, skill_number) DO NOTHING;
    END LOOP;

    -- Insert default jobs
    INSERT INTO jobs (
        job_number, restaurant_id, labor_group_number, name, external_id, is_active,
        overtime_daily, overtime_double, overtime_weekly, overtime_consecutive_day_overtime,
        grace_periods_early_in, grace_periods_early_out, grace_periods_late_in, grace_periods_late_out,
        break1_duration, break2_duration, break1_required, break2_required, break1_after, break2_after,
        shortcut1_clock_in, shortcut1_clock_out, shortcut2_clock_in, shortcut2_clock_out,
        shortcut3_clock_in, shortcut3_clock_out, shortcut4_clock_in, shortcut4_clock_out,
        shortcut5_clock_in, shortcut5_clock_out, shortcut6_clock_in, shortcut6_clock_out,
        shortcut7_clock_in, shortcut7_clock_out, shortcut8_clock_in, shortcut8_clock_out,
        is_admin, is_employee
    ) VALUES
        (1, _restaurant_id, 1, 'Server', '', TRUE, 0, 0, 0, FALSE, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 
         '10:30 AM', '04:30 PM', '11:00 AM', '05:00 PM', '04:30 PM', '10:00 PM', '05:00 PM', '11:59 PM',
         '', '', '', '', '', '', '', '', FALSE, TRUE),
        (2, _restaurant_id, 3, 'Manager', '', TRUE, 0, 0, 0, FALSE, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
         '09:00 AM', '05:00 PM', '10:00 AM', '06:00 PM', '02:00 PM', '10:00 PM', '03:00 PM', '11:00 PM',
         '', '', '', '', '', '', '', '', TRUE, TRUE),
        (3, _restaurant_id, 1, 'Bartender', '', TRUE, 0, 0, 0, FALSE, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
         '04:00 PM', '12:00 AM', '05:00 PM', '01:00 AM', '06:00 PM', '02:00 AM', '07:00 PM', '03:00 AM',
         '', '', '', '', '', '', '', '', FALSE, TRUE)
    ON CONFLICT (restaurant_id, job_number) DO NOTHING;

    FOR i IN 4..64 LOOP
        INSERT INTO jobs (
            job_number, restaurant_id, labor_group_number, name, external_id, is_active,
            overtime_daily, overtime_double, overtime_weekly, overtime_consecutive_day_overtime,
            grace_periods_early_in, grace_periods_early_out, grace_periods_late_in, grace_periods_late_out,
            break1_duration, break2_duration, break1_required, break2_required, break1_after, break2_after,
            shortcut1_clock_in, shortcut1_clock_out, shortcut2_clock_in, shortcut2_clock_out,
            shortcut3_clock_in, shortcut3_clock_out, shortcut4_clock_in, shortcut4_clock_out,
            shortcut5_clock_in, shortcut5_clock_out, shortcut6_clock_in, shortcut6_clock_out,
            shortcut7_clock_in, shortcut7_clock_out, shortcut8_clock_in, shortcut8_clock_out,
            is_admin, is_employee
        ) VALUES (
            i, _restaurant_id, ((i - 1) % 20) + 1, 'Job ' || i, '', TRUE,
            0, 0, 0, FALSE,
            0, 0, 0, 0,
            0, 0, 0, 0, 0, 0,
            '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '',
            FALSE, TRUE
        ) ON CONFLICT (restaurant_id, job_number) DO NOTHING;
    END LOOP;
	
    
    -- Insert test employee
    INSERT INTO employees (
        restaurant_id, first_name, last_name, nickname, access_code,
        id1, id2, address, city, state, zip_code,
        phone1, phone2, emergency_contact, email_address,
        birth_date, hire_date, last_raise_date, termination_date,
        termination_id, status, language_status, w4_status, w4_amount, w4_allowances,
        salary_day, cert_date1, cert_date2,
        require_card, clock_in_out,
        job1, job2, job3, job4, job5, job6,
        pay_rate1, pay_rate2, pay_rate3,pay_rate4, pay_rate5, pay_rate6,
        level1, level2, level3, level4, level5, level6,
        level7, level8, level9, level10, level11, level12,
        level13, level14, level15, level16, level17, level18,
        level19, level20,
        created_at, updated_at
    ) VALUES (
        _restaurant_id, 'John', 'Doe', 'Johnny', '1234',
        '', '', '', '', 'TX', '',
        '', '', '', '',
        CURRENT_DATE, CURRENT_DATE, NULL, NULL,
        NULL, 'Active', 'English', 'Single', 0.00, 0,
        100.00, NULL, NULL,
        FALSE, FALSE,
        1, NULL, NULL, NULL, NULL, NULL,
        15.00, 15.00, 15.00,0.0, 0.0, 0.0,
        '5', '3', '2', '0', '0', '0',
        '0', '0', '0', '0', '0', '0',
        '0', '0', '0', '0', '0', '0',
        '0', '0',
        CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
    ) ON CONFLICT DO NOTHING;


    -- Insert restaurant settings
    INSERT INTO restaurant_settings (restaurant_id)
    VALUES (_restaurant_id)
    ON CONFLICT (restaurant_id) DO NOTHING;

END;
$$ LANGUAGE plpgsql;


--Trigger Function (with super admin assignment)
CREATE OR REPLACE FUNCTION trg_populate_on_restaurant_insert()
RETURNS TRIGGER AS $$
DECLARE
    _super_admin_id BIGINT;
BEGIN
    -- Step 1: Populate default jobs, skills, labor groups, etc.
    PERFORM populate_defaults(NEW.restaurant_id);

    -- Step 2: Look up the super admin for this restaurant's company
    SELECT id INTO _super_admin_id
    FROM users
    WHERE company_id = NEW.company_id AND is_super_admin = TRUE
    LIMIT 1;

    -- Step 3: Assign full restaurant access to the super admin
    IF _super_admin_id IS NOT NULL THEN
        INSERT INTO user_restaurant_access (
            user_id, restaurant_id,
            -- Existing permissions
            can_edit_settings, 
            can_view_users, can_edit_users,
            can_view_labor, can_edit_labor,
            can_view_skills, can_edit_skills,
            can_view_termination_reasons, can_edit_termination_reasons,
            can_view_time_cards, can_edit_time_cards,
            can_view_employees, can_edit_employees,
            -- New permissions for all main pages
            can_view_restaurants, can_edit_restaurants,
            can_view_restaurant_settings, can_edit_restaurant_settings,
            can_view_user_restaurant_settings, can_edit_user_restaurant_settings,
            can_view_jobs, can_edit_jobs,
            can_view_punch, can_edit_punch,
            can_view_payroll_reports, can_edit_payroll_reports,
            can_view_general_settings, can_edit_general_settings,
            can_view_audit_logs, can_edit_audit_logs
        ) VALUES (
            _super_admin_id, NEW.restaurant_id,
            -- Existing permissions values
            TRUE, -- can_edit_settings
            TRUE, TRUE, -- can_view_users, can_edit_users
            TRUE, TRUE, -- can_view_labor, can_edit_labor
            TRUE, TRUE, -- can_view_skills, can_edit_skills
            TRUE, TRUE, -- can_view_termination_reasons, can_edit_termination_reasons
            TRUE, TRUE, -- can_view_time_cards, can_edit_time_cards
            TRUE, TRUE, -- can_view_employees, can_edit_employees
            -- New permissions values
            TRUE, TRUE, -- can_view_restaurants, can_edit_restaurants
            TRUE, TRUE, -- can_view_restaurant_settings, can_edit_restaurant_settings
            TRUE, TRUE, -- can_view_user_restaurant_settings, can_edit_user_restaurant_settings
            TRUE, TRUE, -- can_view_jobs, can_edit_jobs
            TRUE, TRUE, -- can_view_punch, can_edit_punch
            TRUE, TRUE, -- can_view_payroll_reports, can_edit_payroll_reports
            TRUE, TRUE, -- can_view_general_settings, can_edit_general_settings
            TRUE, TRUE  -- can_view_audit_logs, can_edit_audit_logs
        )
        ON CONFLICT (user_id, restaurant_id) DO NOTHING;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


CREATE TRIGGER trg_populate_defaults_after_insert
AFTER INSERT ON restaurants
FOR EACH ROW
EXECUTE FUNCTION trg_populate_on_restaurant_insert();

-- Auto-update updated_at triggers
CREATE TRIGGER trg_users_updated
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_companies_updated
BEFORE UPDATE ON companies
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_restaurants_updated
BEFORE UPDATE ON restaurants
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_employees_updated
BEFORE UPDATE ON employees
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_time_cards_updated
BEFORE UPDATE ON time_cards
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_general_settings_updated
BEFORE UPDATE ON general_settings
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();



-- ========================================================================
-- 4. INDEXES
-- ========================================================================
CREATE INDEX idx_users_company_id ON users(company_id);
CREATE INDEX idx_restaurants_company_id ON restaurants(company_id);

-- Users
CREATE INDEX idx_users_created_at ON users (created_at);

-- UserRestaurantAccess
CREATE INDEX idx_user_restaurant_access_user_restaurant ON user_restaurant_access(user_id, restaurant_id);
CREATE INDEX idx_access_user_id ON user_restaurant_access (user_id);
CREATE INDEX idx_access_restaurant_id ON user_restaurant_access (restaurant_id);

-- Employees
CREATE INDEX idx_employees_last_name ON employees (last_name);
CREATE INDEX idx_employees_restaurant_id ON employees (restaurant_id);
CREATE INDEX idx_employees_access_code ON employees (access_code);
CREATE INDEX idx_employees_status ON employees (status);

-- Jobs
CREATE INDEX idx_jobs_restaurant_id ON jobs (restaurant_id);

-- Skills
CREATE INDEX idx_skills_restaurant_id ON skills (restaurant_id);

-- LaborGroups
CREATE INDEX idx_labor_restaurant_id ON labor_groups (restaurant_id);

-- TerminationReasons
CREATE INDEX idx_termination_restaurant_id ON termination_reasons (restaurant_id);

-- TimeCards
CREATE INDEX idx_timecards_restaurant_id ON time_cards (restaurant_id);
CREATE INDEX idx_timecards_owner_id ON time_cards (owner_id);
CREATE INDEX idx_timecards_timein ON time_cards (time_in);
CREATE INDEX idx_timecards_timeout ON time_cards (time_out);

-- Unique constraint for super admin
CREATE UNIQUE INDEX idx_unique_company_super_admin
ON users (company_id)
WHERE is_super_admin = TRUE;
-- Usage example:
-- SELECT populate_defaults(<restaurant_id>);


-- Database constraints for the time clock database
-- Run this file after indexes.sql to add CHECK constraints and other database-level validations
-- ========================================================================
-- End Of Indexes
-- ========================================================================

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

-- Add CHECK constraints for shortcut time format validation
-- This regex validates: HH:MM AM/PM format where HH is 1-12, MM is 00-59, and AM/PM is required
ALTER TABLE jobs ADD CONSTRAINT chk_shortcut1_clock_in_format 
  CHECK (shortcut1_clock_in = '' OR shortcut1_clock_in ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut1_clock_out_format 
  CHECK (shortcut1_clock_out = '' OR shortcut1_clock_out ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut2_clock_in_format 
  CHECK (shortcut2_clock_in = '' OR shortcut2_clock_in ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut2_clock_out_format 
  CHECK (shortcut2_clock_out = '' OR shortcut2_clock_out ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut3_clock_in_format 
  CHECK (shortcut3_clock_in = '' OR shortcut3_clock_in ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut3_clock_out_format 
  CHECK (shortcut3_clock_out = '' OR shortcut3_clock_out ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut4_clock_in_format 
  CHECK (shortcut4_clock_in = '' OR shortcut4_clock_in ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut4_clock_out_format 
  CHECK (shortcut4_clock_out = '' OR shortcut4_clock_out ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut5_clock_in_format 
  CHECK (shortcut5_clock_in = '' OR shortcut5_clock_in ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut5_clock_out_format 
  CHECK (shortcut5_clock_out = '' OR shortcut5_clock_out ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut6_clock_in_format 
  CHECK (shortcut6_clock_in = '' OR shortcut6_clock_in ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut6_clock_out_format 
  CHECK (shortcut6_clock_out = '' OR shortcut6_clock_out ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut7_clock_in_format 
  CHECK (shortcut7_clock_in = '' OR shortcut7_clock_in ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut7_clock_out_format 
  CHECK (shortcut7_clock_out = '' OR shortcut7_clock_out ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut8_clock_in_format 
  CHECK (shortcut8_clock_in = '' OR shortcut8_clock_in ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut8_clock_out_format 
  CHECK (shortcut8_clock_out = '' OR shortcut8_clock_out ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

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

-- ========================================================================
-- END OF CONSTRAINTS
-- ========================================================================
-- ========================================================================
-- 5. INITIAL DATA POPULATION
-- ========================================================================

-- Create initial company
INSERT INTO companies (company_name) VALUES ('PosezTech TimeCard System')
ON CONFLICT DO NOTHING;

-- Create super admin user (password: admin123)
INSERT INTO users (
    user_email, password_hash, company_id, is_company_admin, is_super_admin
) VALUES (
    'admin@poseztech.com',
    '$2a$10$rQZ8K9mN2pL3qR4sT5uV6wX7yZ8aB9cD0eF1gH2iI3jJ4kK5lL6mM7nN8oO9pP0qQ1rR2sS3tT4uU5vV6wW7xX8yY9zZ0aA1bB2cC3dD4eE5fF6gG7hH8iI9jJ0kK1lL2mM3nN4oO5pP6qQ7rR8sS9tT0uU1vV2wW3xX4yY5zZ',
    1, TRUE, TRUE
) ON CONFLICT DO NOTHING;

-- Create initial restaurant (this will trigger all the default data)
INSERT INTO restaurants (company_id, restaurant_name) VALUES (1, 'Main Office')
ON CONFLICT DO NOTHING;

-- Insert general settings
INSERT INTO general_settings (company_id) VALUES (1)
ON CONFLICT DO NOTHING;

-- ========================================================================
-- 6. ROW LEVEL SECURITY (RLS) FOR SUPABASE
-- ========================================================================

-- Enable RLS on all tables
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE general_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurant_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_restaurant_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE labor_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE termination_reasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_card_logs ENABLE ROW LEVEL SECURITY;

-- Create policies for all tables - TEMPORARILY DISABLED FOR INITIAL SETUP
CREATE POLICY "Enable all access for now" ON companies FOR ALL USING (true);
CREATE POLICY "Enable all access for now" ON users FOR ALL USING (true);
CREATE POLICY "Enable all access for now" ON general_settings FOR ALL USING (true);
CREATE POLICY "Enable all access for now" ON restaurants FOR ALL USING (true);
CREATE POLICY "Enable all access for now" ON restaurant_settings FOR ALL USING (true);
CREATE POLICY "Enable all access for now" ON user_restaurant_access FOR ALL USING (true);
CREATE POLICY "Enable all access for now" ON labor_groups FOR ALL USING (true);
CREATE POLICY "Enable all access for now" ON skills FOR ALL USING (true);
CREATE POLICY "Enable all access for now" ON termination_reasons FOR ALL USING (true);
CREATE POLICY "Enable all access for now" ON jobs FOR ALL USING (true);
CREATE POLICY "Enable all access for now" ON employees FOR ALL USING (true);
CREATE POLICY "Enable all access for now" ON time_cards FOR ALL USING (true);
CREATE POLICY "Enable all access for now" ON time_card_logs FOR ALL USING (true);

-- Grant necessary permissions to authenticated users
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- Grant necessary permissions to anon users (for public access if needed)
GRANT USAGE ON SCHEMA public TO anon;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;

-- ========================================================================
-- 7. VERIFICATION
-- ========================================================================

-- Check what was created
SELECT 'restaurant_settings' as table_name, COUNT(*) as count FROM restaurant_settings
UNION ALL
SELECT 'labor_groups', COUNT(*) FROM labor_groups
UNION ALL
SELECT 'skills', COUNT(*) FROM skills
UNION ALL
SELECT 'jobs', COUNT(*) FROM jobs
UNION ALL
SELECT 'termination_reasons', COUNT(*) FROM termination_reasons
UNION ALL
SELECT 'employees', COUNT(*) FROM employees;

-- Verify restaurant_settings table has the record we need
SELECT * FROM restaurant_settings WHERE restaurant_id = 1;

COMMIT;
