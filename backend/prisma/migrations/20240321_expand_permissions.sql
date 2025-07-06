-- Expand user_restaurant_access permissions
ALTER TABLE user_restaurant_access
    -- View permissions (new)
    ADD COLUMN IF NOT EXISTS can_view_restaurants BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS can_view_restaurant_settings BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS can_view_jobs BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS can_view_punch BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS can_view_payroll_reports BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS can_view_general_settings BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS can_view_audit_logs BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- Additional edit permissions (new)
    ADD COLUMN IF NOT EXISTS can_edit_restaurants BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS can_edit_restaurant_settings BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS can_edit_jobs BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS can_edit_punch BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS can_edit_payroll_reports BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS can_edit_general_settings BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS can_edit_audit_logs BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- Administrative permissions (new)
    ADD COLUMN IF NOT EXISTS is_restaurant_admin BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS can_manage_permissions BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- Report permissions (new)
    ADD COLUMN IF NOT EXISTS can_export_reports BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS can_view_financial_data BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- Advanced features (new)
    ADD COLUMN IF NOT EXISTS can_bulk_edit BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS can_override_settings BOOLEAN NOT NULL DEFAULT FALSE,
    
    -- Audit trail (new)
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS last_modified_by BIGINT REFERENCES users(id);

-- Add trigger for updated_at
CREATE TRIGGER trg_user_restaurant_access_updated
    BEFORE UPDATE ON user_restaurant_access
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_user_restaurant_access_created_at ON user_restaurant_access(created_at);
CREATE INDEX IF NOT EXISTS idx_user_restaurant_access_updated_at ON user_restaurant_access(updated_at);

-- Add a comment explaining the expanded permissions
COMMENT ON TABLE user_restaurant_access IS 'Expanded permission system for user access to restaurants. Includes view/edit permissions, administrative rights, and audit trail.';

-- Update existing super admin users to have all new permissions
UPDATE user_restaurant_access
SET 
    can_view_restaurants = TRUE,
    can_view_restaurant_settings = TRUE,
    can_view_jobs = TRUE,
    can_view_punch = TRUE,
    can_view_payroll_reports = TRUE,
    can_view_general_settings = TRUE,
    can_view_audit_logs = TRUE,
    can_edit_restaurants = TRUE,
    can_edit_restaurant_settings = TRUE,
    can_edit_jobs = TRUE,
    can_edit_punch = TRUE,
    can_edit_payroll_reports = TRUE,
    can_edit_general_settings = TRUE,
    can_edit_audit_logs = TRUE,
    is_restaurant_admin = TRUE,
    can_manage_permissions = TRUE,
    can_export_reports = TRUE,
    can_view_financial_data = TRUE,
    can_bulk_edit = TRUE,
    can_override_settings = TRUE
WHERE user_id IN (
    SELECT id FROM users WHERE is_super_admin = TRUE
); 