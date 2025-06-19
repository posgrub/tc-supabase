-- Triggers for the time clock database
-- Run this file after functions.sql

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