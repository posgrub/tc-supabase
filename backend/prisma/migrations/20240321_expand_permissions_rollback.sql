-- Rollback expanded permissions
ALTER TABLE user_restaurant_access
    -- Remove view permissions
    DROP COLUMN IF EXISTS can_view_restaurants,
    DROP COLUMN IF EXISTS can_view_restaurant_settings,
    DROP COLUMN IF EXISTS can_view_jobs,
    DROP COLUMN IF EXISTS can_view_punch,
    DROP COLUMN IF EXISTS can_view_payroll_reports,
    DROP COLUMN IF EXISTS can_view_general_settings,
    DROP COLUMN IF EXISTS can_view_audit_logs,
    
    -- Remove additional edit permissions
    DROP COLUMN IF EXISTS can_edit_restaurants,
    DROP COLUMN IF EXISTS can_edit_restaurant_settings,
    DROP COLUMN IF EXISTS can_edit_jobs,
    DROP COLUMN IF EXISTS can_edit_punch,
    DROP COLUMN IF EXISTS can_edit_payroll_reports,
    DROP COLUMN IF EXISTS can_edit_general_settings,
    DROP COLUMN IF EXISTS can_edit_audit_logs,
    
    -- Remove administrative permissions
    DROP COLUMN IF EXISTS is_restaurant_admin,
    DROP COLUMN IF EXISTS can_manage_permissions,
    
    -- Remove report permissions
    DROP COLUMN IF EXISTS can_export_reports,
    DROP COLUMN IF EXISTS can_view_financial_data,
    
    -- Remove advanced features
    DROP COLUMN IF EXISTS can_bulk_edit,
    DROP COLUMN IF EXISTS can_override_settings,
    
    -- Remove audit trail
    DROP COLUMN IF EXISTS created_at,
    DROP COLUMN IF EXISTS updated_at,
    DROP COLUMN IF EXISTS last_modified_by;

-- Remove trigger
DROP TRIGGER IF EXISTS trg_user_restaurant_access_updated ON user_restaurant_access;

-- Remove indexes
DROP INDEX IF EXISTS idx_user_restaurant_access_created_at;
DROP INDEX IF EXISTS idx_user_restaurant_access_updated_at; 