-- Very Important SET LOCAL app.current_user_id = '123'; -- inside each DB transaction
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
    labor_group_id INT NOT NULL REFERENCES labor_groups(id),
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
    is_employee BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (restaurant_id, job_number)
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
    owner_id INT REFERENCES employees(employee_id),
    jobs_id INT REFERENCES jobs(jobs_id),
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
        job_number, restaurant_id, labor_group_id, name, external_id, is_active,
        overtime_daily, overtime_double, overtime_weekly, overtime_consecutive_day_overtime,
        grace_periods_early_in, grace_periods_early_out, grace_periods_late_in, grace_periods_late_out,
        break1_duration, break2_duration, break1_required, break2_required, break1_after, break2_after,
        is_admin, is_employee
    ) VALUES
        (1, _restaurant_id, 1, 'Server', '', TRUE, 0, 0, 0, FALSE, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, FALSE, TRUE),
        (2, _restaurant_id, 3, 'Manager', '', TRUE, 0, 0, 0, FALSE, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, TRUE, TRUE),
        (3, _restaurant_id, 1, 'Bartender', '', TRUE, 0, 0, 0, FALSE, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, FALSE, TRUE)
    ON CONFLICT (restaurant_id, job_number) DO NOTHING;

    FOR i IN 4..64 LOOP
        INSERT INTO jobs (
            job_number, restaurant_id, labor_group_id, name, external_id, is_active,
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
            can_edit_users, can_edit_labor, can_edit_settings,
            can_edit_skills, can_edit_termination_reasons,
            can_edit_time_cards, can_edit_employees
        ) VALUES (
            _super_admin_id, NEW.restaurant_id,
            TRUE, TRUE, TRUE, TRUE, TRUE, TRUE, TRUE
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
