-- ========================================================================
-- CLEANUP (safe for re-running this seed in dev)
-- ========================================================================
DELETE FROM user_restaurant_access;
DELETE FROM employees;
DELETE FROM jobs;
DELETE FROM skills;
DELETE FROM termination_reasons;
DELETE FROM labor_groups;
DELETE FROM restaurant_settings;
DELETE FROM restaurants;
DELETE FROM users;
DELETE FROM general_settings;
DELETE FROM companies;

-- ========================================================================
-- 1. Create a Company
-- ========================================================================
WITH new_company AS (
  INSERT INTO companies (company_name)
  VALUES ('Test Company')
  RETURNING company_id
),

-- ========================================================================
-- 2. Create a Super Admin User for That Company
-- ========================================================================
new_user AS (
  INSERT INTO users (
    user_email, password_hash, company_id, is_company_admin, is_super_admin
  )
  SELECT
    'admin@testco.com',
    'hashed-password',  -- Replace with real hash
    company_id,
    TRUE,
    TRUE
  FROM new_company
  RETURNING id AS user_id, company_id
),

-- ========================================================================
-- 3. Create a Restaurant for That Company
-- (This triggers populate_defaults + grants access to the super admin)
new_restaurant AS (
  INSERT INTO restaurants (company_id, restaurant_name)
  SELECT company_id, 'Test Restaurant'
  FROM new_user
  RETURNING restaurant_id
)

-- ========================================================================
-- 4. Insert General Settings for the Company
INSERT INTO general_settings (company_id)
SELECT company_id FROM users WHERE user_email = 'admin@testco.com'
ON CONFLICT (company_id) DO NOTHING;