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

-- 2.1 Users: Stores system user accounts.
CREATE TABLE users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id UUID DEFAULT gen_random_uuid(),
    user_email TEXT NOT NULL UNIQUE CHECK (user_email ~* $$^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$$),
    password_hash TEXT NOT NULL,
    address TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    is_super_admin BOOLEAN GENERATED ALWAYS AS (id = 1) STORED
    , created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    , updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);



-- Prevent deletion of the original (first) user with id = 1
CREATE OR REPLACE FUNCTION prevent_first_user_deletion()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.id = 1 THEN
        RAISE EXCEPTION 'Cannot delete the original system user (id = 1)';
    END IF;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_prevent_first_user_deletion
BEFORE DELETE ON users
FOR EACH ROW
EXECUTE FUNCTION prevent_first_user_deletion();

-- 2.1a UserRestaurantAccess: Assigns restaurants to users with permissions.


-- 2.1 Restaurants: Each user can have multiple restaurants.
CREATE TABLE restaurants (
    restaurant_id SERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id),
    restaurant_name TEXT NOT NULL
    , created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    , updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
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
    automatic_clock_out TIME(0) CHECK (automatic_clock_out BETWEEN '00:00:00' AND '23:59:59'),
    payroll_type payroll_type NOT NULL DEFAULT 'Continuous',
    continuous_start_date TIMESTAMP WITH TIME ZONE,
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
    can_edit_users BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_labor BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_settings BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_skills BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_termination_reasons BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_time_cards BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit_employees BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (user_id, restaurant_id)
);

-- 2.3 LaborGroups: Lookup table for labor groups (1-20).
CREATE TABLE labor_groups (
    labor_group_id SERIAL PRIMARY KEY CHECK (labor_group_id BETWEEN 1 AND 20),
    restaurant_id INT NOT NULL REFERENCES restaurants(restaurant_id),
    name TEXT NOT NULL
);

-- 2.4 Skills: Lookup table for skills (1-20).
CREATE TABLE skills (
    skill_id SERIAL PRIMARY KEY CHECK (skill_id BETWEEN 1 AND 20),
    restaurant_id INT NOT NULL REFERENCES restaurants(restaurant_id),
    name TEXT NOT NULL,
    code TEXT NOT NULL DEFAULT ''
);

-- 2.5 TerminationReasons: Lookup table for termination reasons (1-20).
CREATE TABLE termination_reasons (
    termination_id INT PRIMARY KEY CHECK (termination_id BETWEEN 1 AND 20),
    restaurant_id INT NOT NULL REFERENCES restaurants(restaurant_id),
    name TEXT NOT NULL,
    reason TEXT NOT NULL DEFAULT ''
);

-- 2.6 Jobs: Stores job definitions (1-64).
CREATE TABLE jobs (
    job_id INT PRIMARY KEY CHECK (job_id BETWEEN 1 AND 64),
    restaurant_id INT NOT NULL REFERENCES restaurants(restaurant_id),
    labor_group_id INT NOT NULL REFERENCES labor_groups(labor_group_id),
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
    is_admin BOOLEAN NOT NULL DEFAULT FALSE,
    is_employee BOOLEAN NOT NULL DEFAULT FALSE
);





 -- 2.8 Employees: Stores employee details.
CREATE TABLE employees (
    employee_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    restaurant_id INT NOT NULL REFERENCES restaurants(restaurant_id),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    nickname TEXT NOT NULL,
    access_code TEXT UNIQUE CHECK (access_code ~ '^[0-9]{4}$'),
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
    termination_id INT REFERENCES termination_reasons(termination_id),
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
    job1 INT NOT NULL REFERENCES jobs(job_id),
    job2 INT REFERENCES jobs(job_id),
    job3 INT REFERENCES jobs(job_id),
    job4 INT REFERENCES jobs(job_id),
    job5 INT REFERENCES jobs(job_id),
    job6 INT REFERENCES jobs(job_id),
    pay_rate1 NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    pay_rate2 NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    pay_rate3 NUMERIC(5,2) NOT NULL DEFAULT 0.00,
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
    level20 skill_level NOT NULL DEFAULT '0'

    , created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    , updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2.9 TimeCards: Stores clock-in and clock-out records
CREATE TABLE time_cards (
    time_card_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    restaurant_id INT NOT NULL REFERENCES restaurants(restaurant_id),
    owner_id INT REFERENCES employees(employee_id),
    job_id INT REFERENCES jobs(job_id),
    pay_rate NUMERIC(10, 2),                 -- Pay Rate in Jobs
    deleted BOOLEAN DEFAULT FALSE,            -- False Is Recorded Deleted
    delete_count INT,                         -- For Later Use
    time_in TIMESTAMP,                         -- mm/dd/yyyy hh:nn Date and Time of Clock In
    time_out TIMESTAMP,                        -- mm/dd/yyyy hh:nn Date and Time of Clock Out
    break1_time_in TIME,                      -- hh:nn Time employee went on their first break.
    break1_time_out TIME,                     -- hh:nn Time employee returned from their second break
    break2_time_in TIME,                      -- hh:nn Time employee went on their second break.
    break2_time_out TIME,                     -- hh:nn Time employee returned from their second break
    schedule_id INT,                          -- Record number of schedule record (future).
    automatic_clock_out BOOLEAN DEFAULT FALSE, -- "FALSE" if time card was clocked out automatically at close day.
    added BOOLEAN DEFAULT FALSE,              --"TRUE" if the time record has been added
    edited BOOLEAN DEFAULT FALSE,             --"TRUE" if the time record has been edited.
    regular_time NUMERIC(10, 2),              -- Total Regular Time
    break_time NUMERIC(10, 2),                -- Total Break Time

    -- DailyOvertime = Jobs(OvertimeDaily:RAte) x Employees(PayrateAssigned:Money Per Hour)
    -- if went over the RestSettings(OvertimeDailyHours)
    daily_overtime NUMERIC(10, 2),            -- Daily Overtime Hours

    -- WeeklyOvertime = Jobs(OvertimeWeekly:Rate) x Employees(PayrateAssigned:Money Per Hour)
    -- if went over the RestSettings(OvertimeWeeklyHours:Hours)
    -- for example if they worked over the Over 40 hours for that week
    -- its the overtime rate * hours
    weekly_overtime NUMERIC(10, 2),           -- Weekly Overtime Hours

    -- OvertimeDoubleHours = Jobs(OvertimeDouble:Rate) x Employees(PayrateAssigned:Money Per Hour)
    -- if went over the RestSettings(OvertimeDoubleHours:Hours)
    -- for example if they worked double shifts and the hours what set at 6 hours
    -- it and the first shift was 7 hours the double rate would kick in
    double_overtime NUMERIC(10, 2),           -- Double Overtime Hours

    total_time NUMERIC(10, 2),                -- Total Hours of Time card
    daily_ot_rate NUMERIC(10, 2),             -- Jobs(OvertimeDaily:RAte) at time of completed time card
    weekly_ot_rate NUMERIC(10, 2),            -- Jobs(OvertimeWeekly:Rate) at time of completed time card
    double_ot_rate NUMERIC(10, 2),            -- Jobs(OvertimeDouble:Rate) at time of completed time card
    cost NUMERIC(10, 2),                      -- total cost in money for the timecard
    overhead NUMERIC(10, 2),                  -- Future ??
    total_cost NUMERIC(10, 2),                -- Overhead + Cost
    regular_pay NUMERIC(10, 2),               -- Pay at regular rate.
    daily_ot_pay NUMERIC(10, 2),             -- Pay at Daily OverTime rate
    weekly_ot_pay NUMERIC(10, 2),            -- Pay at weekly OverTime rate.
    double_ot_pay NUMERIC(10, 2),            -- Pay at Double OverTime rate.
    break1_new_time_in TIMESTAMP,            -- mm/dd/yyyy hh:nn
    break1_new_time_out TIMESTAMP,           -- mm/dd/yyyy hh:nn
    break2_new_time_in TIMESTAMP,            -- mm/dd/yyyy hh:nn
    break2_new_time_out TIMESTAMP,           -- mm/dd/yyyy hh:nn
    sixth_day_overtime NUMERIC(10, 2),       -- hours worked after 5 days in any pay 7 day pay period
    seventh_day_overtime NUMERIC(10, 2),     -- hours worked after 6 days in any pay 7 day pay period
    sixth_day_ot_rate NUMERIC(10, 2),         -- RestaurantSettings:(Overtime6thDayRate:Rate)
    seventh_day_ot_rate NUMERIC(10, 2),       -- RestaurantSettings:(Overtime7thDayRate:Rate)

    sixth_day_ot_pay NUMERIC(10, 2),          -- RestaurantSettings:(Overtime6thDayRate:Rate)
                                             -- x  hours over 6th x Payrate

    seventh_day_ot_pay NUMERIC(10, 2),        -- RestaurantSettings:(Overtime7thDayRate:Rate)
                                             -- x  hours over 7th x Payrate

    -- Adjustments
    -- User-defined fields that allow the user to record information associated with the Time Card.
    -- They also appear on the Payroll Report.
    -- The names of these fields are defined in RestaurantSettinsgs Adjustments.
    adjustment1 NUMERIC(10, 2),
    adjustment2 NUMERIC(10, 2),
    adjustment3 NUMERIC(10, 2),
    adjustment4 NUMERIC(10, 2)
    , created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    , updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ========================================================================
-- 3. FUNCTION & TRIGGER FOR DEFAULT DATA POPULATION
-- ========================================================================
CREATE OR REPLACE FUNCTION populate_defaults(_restaurant_id INT)
RETURNS VOID AS $$
BEGIN
    -- labor_groups
    INSERT INTO labor_groups (restaurant_id, labor_group_id, name)
    VALUES (_restaurant_id, 1, 'FOH'), (_restaurant_id, 2, 'BOH'), (_restaurant_id, 3, 'Management')
    ON CONFLICT (labor_group_id) DO NOTHING;

    FOR i IN 4..20 LOOP
        INSERT INTO labor_groups (restaurant_id, labor_group_id, name)
        VALUES (_restaurant_id, i, 'Group ' || i)
        ON CONFLICT (labor_group_id) DO NOTHING;
    END LOOP;

    -- termination_reasons
    INSERT INTO termination_reasons (restaurant_id, termination_id, name, reason)
    VALUES
        (_restaurant_id, 1, 'Late', 'Employee was consistently late beyond the allowed limit.'),
        (_restaurant_id, 2, 'Rude', 'Employee exhibited inappropriate behavior.'),
        (_restaurant_id, 3, 'Theft', 'Employee was found guilty of theft.')
    ON CONFLICT (termination_id) DO NOTHING;

    FOR i IN 4..20 LOOP
        INSERT INTO termination_reasons (restaurant_id, termination_id, name, reason)
        VALUES (_restaurant_id, i, 'Reason ' || i, 'Description ' || i)
        ON CONFLICT (termination_id) DO NOTHING;
    END LOOP;

    -- skills
    INSERT INTO skills (restaurant_id, skill_id, name, code)
    VALUES (_restaurant_id, 1, 'Cook', 'C'), (_restaurant_id, 2, 'Server', 'S'), (_restaurant_id, 3, 'Bartender', 'B')
    ON CONFLICT (skill_id) DO NOTHING;

    FOR i IN 4..20 LOOP
        INSERT INTO skills (restaurant_id, skill_id, name, code)
        VALUES (_restaurant_id, i, 'Skill ' || i, 'Code' || i)
        ON CONFLICT (skill_id) DO NOTHING;
    END LOOP;

    -- Insert default jobs
    INSERT INTO jobs (
        job_id, restaurant_id, labor_group_id, name, external_id, is_active,
        overtime_daily, overtime_double, overtime_weekly, overtime_consecutive_day_overtime,
        grace_periods_early_in, grace_periods_early_out, grace_periods_late_in, grace_periods_late_out,
        break1_duration, break2_duration, break1_required, break2_required, break1_after, break2_after,
        is_admin, is_employee
    ) VALUES
        (1, _restaurant_id, 1, 'Server', '', TRUE, 0, 0, 0, FALSE, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, FALSE, TRUE),
        (2, _restaurant_id, 3, 'Manager', '', TRUE, 0, 0, 0, FALSE, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, TRUE, TRUE),
        (3, _restaurant_id, 1, 'Bartender', '', TRUE, 0, 0, 0, FALSE, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, FALSE, TRUE)
    ON CONFLICT (job_id) DO NOTHING;

    FOR i IN 4..64 LOOP
        INSERT INTO jobs (
            job_id, restaurant_id, labor_group_id, name, external_id, is_active,
            overtime_daily, overtime_double, overtime_weekly, overtime_consecutive_day_overtime,
            grace_periods_early_in, grace_periods_early_out, grace_periods_late_in, grace_periods_late_out,
            break1_duration, break2_duration, break1_required, break2_required, break1_after, break2_after,
            is_admin, is_employee
        ) VALUES (
            i, _restaurant_id, (i % 20) + 1, 'Job ' || i, '', TRUE,
            0, 0, 0, FALSE,
            0, 0, 0, 0,
            0, 0, 0, 0, 0, 0,
            FALSE, TRUE
        ) ON CONFLICT (job_id) DO NOTHING;
    END LOOP;

    -- Insert test employee
    INSERT INTO employees (
        restaurant_id, first_name, last_name, nickname, access_code, status, language_status,
        w4_status, w4_amount, salary_day, job1, pay_rate1, pay_rate2, pay_rate3,
        level1, level2, level3,
        id1, id2, address, city, state, zip_code,
        phone1, phone2, emergency_contact, email_address,
        hire_date, require_card, clock_in_out
    ) VALUES (
        _restaurant_id, 'John', 'Doe', 'Johnny', '1234', 'Active', 'English',
        'Single', 0.00, 100.00, 1, 15.00, 15.00, 15.00,
        '5', '3', '2',
        '', '', '', '', 'TX', '',
        '', '', '', '',
        CURRENT_DATE, FALSE, FALSE
    ) ON CONFLICT DO NOTHING;

    INSERT INTO restaurant_settings (restaurant_id)
    VALUES (_restaurant_id)
    ON CONFLICT (restaurant_id) DO NOTHING;

END;
$$ LANGUAGE plpgsql;

-- 3.1 Trigger to populate defaults when a Restaurant is inserted
CREATE OR REPLACE FUNCTION trg_populate_on_restaurant_insert()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM populate_defaults(NEW.restaurant_id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_populate_defaults_after_insert
AFTER INSERT ON restaurants
FOR EACH ROW
EXECUTE FUNCTION trg_populate_on_restaurant_insert();


-- ========================================================================
-- 4. INDEXES
-- ========================================================================

-- Users
CREATE INDEX idx_users_created_at ON users (created_at);

-- Restaurants
CREATE INDEX idx_restaurants_user_id ON restaurants (user_id);

-- UserRestaurantAccess
CREATE INDEX idx_access_user_id ON user_restaurant_access (user_id);
CREATE INDEX idx_access_restaurant_id ON user_restaurant_access (restaurant_id);

-- Employees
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

-- Usage example:
-- SELECT populate_defaults(<restaurant_id>);
