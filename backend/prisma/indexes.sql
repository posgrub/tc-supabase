-- Additional indexes for the time clock database
-- Run this file after triggers.sql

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