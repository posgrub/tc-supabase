-- Post-Migration Script for Triggers, Functions, and Procedures
-- This script should be run after Prisma migrations to add database logic

-- ========================================================================
-- 1. FUNCTIONS
-- ========================================================================

-- Function to Auto Update updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to Populate Defaults for Restaurant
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
        is_admin, is_employee
    ) VALUES
        (1, _restaurant_id, 1, 'Server', '', TRUE, 0, 0, 0, FALSE, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, FALSE, TRUE),
        (2, _restaurant_id, 3, 'Manager', '', TRUE, 0, 0, 0, FALSE, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, TRUE, TRUE),
        (3, _restaurant_id, 1, 'Bartender', '', TRUE, 0, 0, 0, FALSE, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, FALSE, TRUE)
    ON CONFLICT (restaurant_id, job_number) DO NOTHING;

    FOR i IN 4..64 LOOP
        INSERT INTO jobs (
            job_number, restaurant_id, labor_group_number, name, external_id, is_active,
            overtime_daily, overtime_double, overtime_weekly, overtime_consecutive_day_overtime,
            grace_periods_early_in, grace_periods_early_out, grace_periods_late_in, grace_periods_late_out,
            break1_duration, break2_duration, break1_required, break2_required, break1_after, break2_after,
            is_admin, is_employee
        ) VALUES (
            i, _restaurant_id, ((i - 1) % 20) + 1, 'Job ' || i, '', TRUE,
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

-- Trigger Function (with super admin assignment)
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

-- ========================================================================
-- 2. TRIGGERS
-- ========================================================================

-- Trigger to populate defaults after restaurant insert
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

-- Prevent super admin deletion
CREATE TRIGGER trg_prevent_super_admin_deletion
BEFORE DELETE ON users
FOR EACH ROW
EXECUTE FUNCTION prevent_super_admin_deletion();

-- ========================================================================
-- 3. ADDITIONAL INDEXES
-- ========================================================================

CREATE INDEX idx_users_company_id ON users(company_id);
CREATE INDEX idx_restaurants_company_id ON restaurants(company_id);
CREATE INDEX idx_users_created_at ON users (created_at);
CREATE INDEX idx_user_restaurant_access_user_restaurant ON user_restaurant_access(user_id, restaurant_id);
CREATE INDEX idx_access_user_id ON user_restaurant_access (user_id);
CREATE INDEX idx_access_restaurant_id ON user_restaurant_access (restaurant_id);
CREATE INDEX idx_employees_last_name ON employees (last_name);
CREATE INDEX idx_employees_restaurant_id ON employees (restaurant_id);
CREATE INDEX idx_employees_access_code ON employees (access_code);
CREATE INDEX idx_employees_status ON employees (status);
CREATE INDEX idx_jobs_restaurant_id ON jobs (restaurant_id);
CREATE INDEX idx_skills_restaurant_id ON skills (restaurant_id);
CREATE INDEX idx_labor_restaurant_id ON labor_groups (restaurant_id);
CREATE INDEX idx_termination_restaurant_id ON termination_reasons (restaurant_id);
CREATE INDEX idx_timecards_restaurant_id ON time_cards (restaurant_id);
CREATE INDEX idx_timecards_owner_id ON time_cards (owner_id);
CREATE INDEX idx_timecards_timein ON time_cards (time_in);
CREATE INDEX idx_timecards_timeout ON time_cards (time_out);

-- Unique constraint for super admin
CREATE UNIQUE INDEX idx_unique_company_super_admin
ON users (company_id)
WHERE is_super_admin = TRUE; 