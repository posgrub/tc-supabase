-- Comprehensive logging functions for time card actions
-- This system tracks all possible actions on time cards with detailed context

-- ========================================================================
-- ENHANCED LOGGING FUNCTIONS
-- ========================================================================

-- Main function to log time card actions with comprehensive details
CREATE OR REPLACE FUNCTION log_time_card_action(
    _time_card_id BIGINT,
    _restaurant_id INT,
    _owner_id INT,
    _action_type VARCHAR(50),
    _action_details JSONB DEFAULT NULL,
    _created_by_employee INT DEFAULT NULL,
    _created_by_user BIGINT DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _log_id BIGINT;
BEGIN
    -- Validate action type against comprehensive list
    IF _action_type NOT IN (
        -- Basic clock operations
        'CLOCK_IN', 'CLOCK_OUT', 'AUTO_CLOCK_OUT',
        
        -- Break operations
        'BREAK1_START', 'BREAK1_END', 'BREAK2_START', 'BREAK2_END',
        'BREAK1_EDIT', 'BREAK2_EDIT', 'BREAK1_DELETE', 'BREAK2_DELETE',
        
        -- Time card management
        'TIME_CARD_CREATE', 'TIME_CARD_EDIT', 'TIME_CARD_DELETE', 'TIME_CARD_RESTORE',
        'TIME_CARD_APPROVE', 'TIME_CARD_REJECT', 'TIME_CARD_LOCK', 'TIME_CARD_UNLOCK',
        
        -- Time adjustments
        'TIME_IN_EDIT', 'TIME_OUT_EDIT', 'TIME_ADJUSTMENT', 'OVERTIME_ADJUSTMENT',
        'PAY_RATE_CHANGE', 'JOB_CHANGE', 'SCHEDULE_CHANGE',
        
        -- Calculations and processing
        'OVERTIME_CALCULATION', 'PAY_CALCULATION', 'BREAK_CALCULATION',
        'AUTOMATIC_PROCESSING', 'MANUAL_PROCESSING',
        
        -- System operations
        'SYSTEM_BACKUP', 'SYSTEM_RESTORE', 'DATA_IMPORT', 'DATA_EXPORT',
        'BULK_OPERATION', 'SCHEDULED_TASK',
        
        -- Administrative actions
        'ADMIN_OVERRIDE', 'PERMISSION_CHANGE', 'SETTING_CHANGE',
        'EMPLOYEE_ACCESS_CHANGE', 'RESTAURANT_ACCESS_CHANGE',
        
        -- Permission and access management
        'BULK_PERMISSION_CHANGE', 'ACCESS_DENIED', 'SUPER_ADMIN_ACTION',
        'USER_PERMISSION_GRANT', 'USER_PERMISSION_REVOKE',
        'RESTAURANT_ASSIGNMENT', 'RESTAURANT_UNASSIGNMENT',
        
        -- User management
        'USER_CREATE', 'USER_UPDATE', 'USER_DELETE',
        
        -- Employee management
        'EMPLOYEE_CREATE', 'EMPLOYEE_UPDATE', 'EMPLOYEE_TERMINATION', 'EMPLOYEE_REACTIVATION',
        
        -- Compliance and reporting
        'COMPLIANCE_CHECK', 'AUDIT_LOG', 'REPORT_GENERATION',
        'LABOR_LAW_VIOLATION', 'OVERTIME_WARNING',
        
        -- Error handling
        'ERROR_LOG', 'VALIDATION_FAILURE', 'SYSTEM_ERROR',
        'DUPLICATE_ENTRY', 'INVALID_DATA'
    ) THEN
        RAISE EXCEPTION 'Invalid action_type: %. Valid types: CLOCK_IN, CLOCK_OUT, BREAK1_START, BREAK1_END, TIME_CARD_EDIT, TIME_CARD_DELETE, PERMISSION_CHANGE, ACCESS_DENIED, etc.', _action_type;
    END IF;

    -- Validate that either employee or user is specified, but not both
    IF _created_by_employee IS NOT NULL AND _created_by_user IS NOT NULL THEN
        RAISE EXCEPTION 'Cannot specify both created_by_employee and created_by_user';
    END IF;

    -- Insert the log entry
    INSERT INTO time_card_logs (
        time_card_id, restaurant_id, owner_id, action_type, action_details,
        created_by_employee, created_by_user, ip_address, user_agent
    ) VALUES (
        _time_card_id, _restaurant_id, _owner_id, _action_type, _action_details,
        _created_by_employee, _created_by_user, _ip_address, _user_agent
    ) RETURNING log_id INTO _log_id;

    RETURN _log_id;
END;
$$ LANGUAGE plpgsql;

-- ========================================================================
-- SPECIALIZED LOGGING FUNCTIONS
-- ========================================================================

-- Function to log employee actions (PIN-based)
CREATE OR REPLACE FUNCTION log_employee_time_card_action(
    _time_card_id BIGINT,
    _restaurant_id INT,
    _owner_id INT,
    _action_type VARCHAR(50),
    _action_details JSONB DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
BEGIN
    RETURN log_time_card_action(
        _time_card_id, _restaurant_id, _owner_id, _action_type, 
        _action_details, _owner_id, NULL, _ip_address, _user_agent
    );
END;
$$ LANGUAGE plpgsql;

-- Function to log user actions (admin/manager)
CREATE OR REPLACE FUNCTION log_user_time_card_action(
    _time_card_id BIGINT,
    _restaurant_id INT,
    _owner_id INT,
    _action_type VARCHAR(50),
    _user_id BIGINT,
    _action_details JSONB DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
BEGIN
    RETURN log_time_card_action(
        _time_card_id, _restaurant_id, _owner_id, _action_type, 
        _action_details, NULL, _user_id, _ip_address, _user_agent
    );
END;
$$ LANGUAGE plpgsql;

-- ========================================================================
-- SPECIFIC ACTION LOGGING FUNCTIONS
-- ========================================================================

-- Log time card deletion with recovery information
CREATE OR REPLACE FUNCTION log_time_card_deletion(
    _time_card_id BIGINT,
    _restaurant_id INT,
    _owner_id INT,
    _deleted_by_user BIGINT,
    _deletion_reason TEXT DEFAULT NULL,
    _recovery_available BOOLEAN DEFAULT TRUE,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
BEGIN
    _action_details := jsonb_build_object(
        'deletion_reason', _deletion_reason,
        'recovery_available', _recovery_available,
        'deleted_at', NOW(),
        'time_card_data', (
            SELECT jsonb_build_object(
                'time_in', time_in,
                'time_out', time_out,
                'total_time', total_time,
                'regular_time', regular_time,
                'overtime', daily_overtime + weekly_overtime + double_overtime,
                'pay_rate', pay_rate,
                'job_id', jobs_id
            )
            FROM time_cards 
            WHERE time_card_id = _time_card_id
        )
    );

    RETURN log_user_time_card_action(
        _time_card_id, _restaurant_id, _owner_id, 'TIME_CARD_DELETE',
        _deleted_by_user, _action_details, _ip_address, _user_agent
    );
END;
$$ LANGUAGE plpgsql;

-- Log time card restoration
CREATE OR REPLACE FUNCTION log_time_card_restoration(
    _time_card_id BIGINT,
    _restaurant_id INT,
    _owner_id INT,
    _restored_by_user BIGINT,
    _restoration_reason TEXT DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
BEGIN
    _action_details := jsonb_build_object(
        'restoration_reason', _restoration_reason,
        'restored_at', NOW(),
        'original_deletion_log', (
            SELECT log_id 
            FROM time_card_logs 
            WHERE time_card_id = _time_card_id 
            AND action_type = 'TIME_CARD_DELETE'
            ORDER BY created_at DESC 
            LIMIT 1
        )
    );

    RETURN log_user_time_card_action(
        _time_card_id, _restaurant_id, _owner_id, 'TIME_CARD_RESTORE',
        _restored_by_user, _action_details, _ip_address, _user_agent
    );
END;
$$ LANGUAGE plpgsql;

-- Log time card edits with before/after comparison
CREATE OR REPLACE FUNCTION log_time_card_edit(
    _time_card_id BIGINT,
    _restaurant_id INT,
    _owner_id INT,
    _edited_by_user BIGINT,
    _field_name VARCHAR(50),
    _old_value TEXT,
    _new_value TEXT,
    _edit_reason TEXT DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
BEGIN
    _action_details := jsonb_build_object(
        'field_name', _field_name,
        'old_value', _old_value,
        'new_value', _new_value,
        'edit_reason', _edit_reason,
        'edited_at', NOW(),
        'impact_assessment', CASE 
            WHEN _field_name IN ('time_in', 'time_out', 'break1_time_in', 'break1_time_out', 'break2_time_in', 'break2_time_out') 
            THEN 'TIME_IMPACT'
            WHEN _field_name IN ('pay_rate', 'jobs_id') 
            THEN 'PAY_IMPACT'
            ELSE 'MINOR_IMPACT'
        END
    );

    RETURN log_user_time_card_action(
        _time_card_id, _restaurant_id, _owner_id, 'TIME_CARD_EDIT',
        _edited_by_user, _action_details, _ip_address, _user_agent
    );
END;
$$ LANGUAGE plpgsql;

-- Log break operations
CREATE OR REPLACE FUNCTION log_break_operation(
    _time_card_id BIGINT,
    _restaurant_id INT,
    _owner_id INT,
    _break_number INT, -- 1 or 2
    _operation VARCHAR(20), -- 'START', 'END', 'EDIT', 'DELETE'
    _performed_by_employee INT DEFAULT NULL,
    _performed_by_user BIGINT DEFAULT NULL,
    _break_time TIME DEFAULT NULL,
    _operation_reason TEXT DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_type VARCHAR(50);
    _action_details JSONB;
    _log_id BIGINT;
BEGIN
    -- Determine action type
    _action_type := 'BREAK' || _break_number || '_' || _operation;
    
    -- Build action details
    _action_details := jsonb_build_object(
        'break_number', _break_number,
        'operation', _operation,
        'break_time', _break_time,
        'operation_reason', _operation_reason,
        'performed_at', NOW()
    );

    -- Log the action
    IF _performed_by_employee IS NOT NULL THEN
        _log_id := log_employee_time_card_action(
            _time_card_id, _restaurant_id, _owner_id, _action_type,
            _action_details, _ip_address, _user_agent
        );
    ELSE
        _log_id := log_user_time_card_action(
            _time_card_id, _restaurant_id, _owner_id, _action_type,
            _performed_by_user, _action_details, _ip_address, _user_agent
        );
    END IF;

    RETURN _log_id;
END;
$$ LANGUAGE plpgsql;

-- Log overtime calculations
CREATE OR REPLACE FUNCTION log_overtime_calculation(
    _time_card_id BIGINT,
    _restaurant_id INT,
    _owner_id INT,
    _daily_overtime DECIMAL DEFAULT NULL,
    _weekly_overtime DECIMAL DEFAULT NULL,
    _double_overtime DECIMAL DEFAULT NULL,
    _calculation_method VARCHAR(50) DEFAULT 'AUTOMATIC',
    _calculated_by_user BIGINT DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
BEGIN
    _action_details := jsonb_build_object(
        'daily_overtime', _daily_overtime,
        'weekly_overtime', _weekly_overtime,
        'double_overtime', _double_overtime,
        'calculation_method', _calculation_method,
        'calculated_at', NOW(),
        'restaurant_settings', (
            SELECT jsonb_build_object(
                'overtime_daily_hours', overtime_daily_hours,
                'overtime_weekly_hours', overtime_weekly_hours,
                'overtime_double_hours', overtime_double_hours
            )
            FROM restaurant_settings 
            WHERE restaurant_id = _restaurant_id
        )
    );

    RETURN log_user_time_card_action(
        _time_card_id, _restaurant_id, _owner_id, 'OVERTIME_CALCULATION',
        _calculated_by_user, _action_details, _ip_address, _user_agent
    );
END;
$$ LANGUAGE plpgsql;

-- Log pay rate changes
CREATE OR REPLACE FUNCTION log_pay_rate_change(
    _time_card_id BIGINT,
    _restaurant_id INT,
    _owner_id INT,
    _old_pay_rate DECIMAL,
    _new_pay_rate DECIMAL,
    _changed_by_user BIGINT,
    _change_reason TEXT DEFAULT NULL,
    _effective_date DATE DEFAULT CURRENT_DATE,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
BEGIN
    _action_details := jsonb_build_object(
        'old_pay_rate', _old_pay_rate,
        'new_pay_rate', _new_pay_rate,
        'pay_rate_difference', _new_pay_rate - _old_pay_rate,
        'change_reason', _change_reason,
        'effective_date', _effective_date,
        'changed_at', NOW()
    );

    RETURN log_user_time_card_action(
        _time_card_id, _restaurant_id, _owner_id, 'PAY_RATE_CHANGE',
        _changed_by_user, _action_details, _ip_address, _user_agent
    );
END;
$$ LANGUAGE plpgsql;

-- Log job changes
CREATE OR REPLACE FUNCTION log_job_change(
    _time_card_id BIGINT,
    _restaurant_id INT,
    _owner_id INT,
    _old_job_id INT,
    _new_job_id INT,
    _changed_by_user BIGINT,
    _change_reason TEXT DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
BEGIN
    _action_details := jsonb_build_object(
        'old_job_id', _old_job_id,
        'new_job_id', _new_job_id,
        'old_job_name', (SELECT name FROM jobs WHERE jobs_id = _old_job_id),
        'new_job_name', (SELECT name FROM jobs WHERE jobs_id = _new_job_id),
        'change_reason', _change_reason,
        'changed_at', NOW()
    );

    RETURN log_user_time_card_action(
        _time_card_id, _restaurant_id, _owner_id, 'JOB_CHANGE',
        _changed_by_user, _action_details, _ip_address, _user_agent
    );
END;
$$ LANGUAGE plpgsql;

-- ========================================================================
-- BULK OPERATION LOGGING
-- ========================================================================

-- Log bulk operations (multiple time cards)
CREATE OR REPLACE FUNCTION log_bulk_operation(
    _restaurant_id INT,
    _operation_type VARCHAR(50),
    _affected_time_cards INT[],
    _performed_by_user BIGINT,
    _operation_summary JSONB,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
    _log_id BIGINT;
BEGIN
    _action_details := jsonb_build_object(
        'operation_type', _operation_type,
        'affected_time_cards_count', array_length(_affected_time_cards, 1),
        'affected_time_cards', _affected_time_cards,
        'operation_summary', _operation_summary,
        'performed_at', NOW()
    );

    -- Use NULL for time_card_id and owner_id for bulk operations
    _log_id := log_time_card_action(
        NULL, _restaurant_id, NULL, 'BULK_OPERATION',
        _action_details, NULL, _performed_by_user, _ip_address, _user_agent
    );

    RETURN _log_id;
END;
$$ LANGUAGE plpgsql;

-- ========================================================================
-- SYSTEM OPERATION LOGGING
-- ========================================================================

-- Log system operations
CREATE OR REPLACE FUNCTION log_system_operation(
    _restaurant_id INT,
    _operation_type VARCHAR(50),
    _operation_details JSONB,
    _system_user_id BIGINT DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL
)
RETURNS BIGINT AS $$
BEGIN
    RETURN log_time_card_action(
        NULL, _restaurant_id, NULL, _operation_type,
        _operation_details, NULL, _system_user_id, _ip_address, 'SYSTEM'
    );
END;
$$ LANGUAGE plpgsql;

-- ========================================================================
-- PERMISSION AND ACCESS LOGGING FUNCTIONS
-- ========================================================================

-- Log user restaurant access permission changes
CREATE OR REPLACE FUNCTION log_permission_change(
    _restaurant_id INT,
    _target_user_id BIGINT,
    _changed_by_user BIGINT,
    _permission_type VARCHAR(50),
    _old_value BOOLEAN,
    _new_value BOOLEAN,
    _change_reason TEXT DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
    _log_id BIGINT;
BEGIN
    _action_details := jsonb_build_object(
        'permission_type', _permission_type,
        'old_value', _old_value,
        'new_value', _new_value,
        'change_reason', _change_reason,
        'changed_at', NOW(),
        'target_user_email', (
            SELECT user_email 
            FROM users 
            WHERE id = _target_user_id
        ),
        'changed_by_user_email', (
            SELECT user_email 
            FROM users 
            WHERE id = _changed_by_user
        ),
        'restaurant_name', (
            SELECT restaurant_name 
            FROM restaurants 
            WHERE restaurant_id = _restaurant_id
        )
    );

    -- Log the permission change
    _log_id := log_time_card_action(
        NULL, _restaurant_id, NULL, 'PERMISSION_CHANGE',
        _action_details, NULL, _changed_by_user, _ip_address, _user_agent
    );

    RETURN _log_id;
END;
$$ LANGUAGE plpgsql;

-- Log user restaurant assignment changes
CREATE OR REPLACE FUNCTION log_restaurant_assignment_change(
    _restaurant_id INT,
    _target_user_id BIGINT,
    _changed_by_user BIGINT,
    _action_type VARCHAR(20), -- 'ASSIGN' or 'UNASSIGN'
    _change_reason TEXT DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
    _log_id BIGINT;
BEGIN
    _action_details := jsonb_build_object(
        'action_type', _action_type,
        'change_reason', _change_reason,
        'changed_at', NOW(),
        'target_user_email', (
            SELECT user_email 
            FROM users 
            WHERE id = _target_user_id
        ),
        'changed_by_user_email', (
            SELECT user_email 
            FROM users 
            WHERE id = _changed_by_user
        ),
        'restaurant_name', (
            SELECT restaurant_name 
            FROM restaurants 
            WHERE restaurant_id = _restaurant_id
        ),
        'target_user_is_super_admin', (
            SELECT is_super_admin 
            FROM users 
            WHERE id = _target_user_id
        )
    );

    -- Log the assignment change
    _log_id := log_time_card_action(
        NULL, _restaurant_id, NULL, 'RESTAURANT_ACCESS_CHANGE',
        _action_details, NULL, _changed_by_user, _ip_address, _user_agent
    );

    RETURN _log_id;
END;
$$ LANGUAGE plpgsql;

-- Log bulk permission changes
CREATE OR REPLACE FUNCTION log_bulk_permission_change(
    _restaurant_id INT,
    _target_user_id BIGINT,
    _changed_by_user BIGINT,
    _permission_changes JSONB,
    _change_reason TEXT DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
    _log_id BIGINT;
BEGIN
    _action_details := jsonb_build_object(
        'permission_changes', _permission_changes,
        'change_reason', _change_reason,
        'changed_at', NOW(),
        'target_user_email', (
            SELECT user_email 
            FROM users 
            WHERE id = _target_user_id
        ),
        'changed_by_user_email', (
            SELECT user_email 
            FROM users 
            WHERE id = _changed_by_user
        ),
        'restaurant_name', (
            SELECT restaurant_name 
            FROM restaurants 
            WHERE restaurant_id = _restaurant_id
        ),
        'changes_count', jsonb_array_length(_permission_changes)
    );

    -- Log the bulk permission change
    _log_id := log_time_card_action(
        NULL, _restaurant_id, NULL, 'BULK_PERMISSION_CHANGE',
        _action_details, NULL, _changed_by_user, _ip_address, _user_agent
    );

    RETURN _log_id;
END;
$$ LANGUAGE plpgsql;

-- Log access denied attempts
CREATE OR REPLACE FUNCTION log_access_denied(
    _restaurant_id INT,
    _user_id BIGINT,
    _attempted_action VARCHAR(100),
    _required_permission VARCHAR(50),
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
    _log_id BIGINT;
BEGIN
    _action_details := jsonb_build_object(
        'attempted_action', _attempted_action,
        'required_permission', _required_permission,
        'denied_at', NOW(),
        'user_email', (
            SELECT user_email 
            FROM users 
            WHERE id = _user_id
        ),
        'restaurant_name', (
            SELECT restaurant_name 
            FROM restaurants 
            WHERE restaurant_id = _restaurant_id
        ),
        'user_permissions', (
            SELECT jsonb_build_object(
                'can_view_users', can_view_users,
                'can_edit_users', can_edit_users,
                'can_view_labor', can_view_labor,
                'can_edit_labor', can_edit_labor,
                'can_view_skills', can_view_skills,
                'can_edit_skills', can_edit_skills,
                'can_view_termination_reasons', can_view_termination_reasons,
                'can_edit_termination_reasons', can_edit_termination_reasons,
                'can_view_time_cards', can_view_time_cards,
                'can_edit_time_cards', can_edit_time_cards,
                'can_view_employees', can_view_employees,
                'can_edit_employees', can_edit_employees,
                'can_view_restaurants', can_view_restaurants,
                'can_edit_restaurants', can_edit_restaurants,
                'can_view_restaurant_settings', can_view_restaurant_settings,
                'can_edit_restaurant_settings', can_edit_restaurant_settings,
                'can_view_user_restaurant_settings', can_view_user_restaurant_settings,
                'can_edit_user_restaurant_settings', can_edit_user_restaurant_settings,
                'can_view_jobs', can_view_jobs,
                'can_edit_jobs', can_edit_jobs,
                'can_view_punch', can_view_punch,
                'can_edit_punch', can_edit_punch,
                'can_view_payroll_reports', can_view_payroll_reports,
                'can_edit_payroll_reports', can_edit_payroll_reports,
                'can_view_general_settings', can_view_general_settings,
                'can_edit_general_settings', can_edit_general_settings,
                'can_view_audit_logs', can_view_audit_logs,
                'can_edit_audit_logs', can_edit_audit_logs
            )
            FROM user_restaurant_access 
            WHERE user_id = _user_id AND restaurant_id = _restaurant_id
        )
    );

    -- Log the access denied attempt
    _log_id := log_time_card_action(
        NULL, _restaurant_id, NULL, 'ACCESS_DENIED',
        _action_details, NULL, _user_id, _ip_address, _user_agent
    );

    RETURN _log_id;
END;
$$ LANGUAGE plpgsql;

-- Log super admin actions
CREATE OR REPLACE FUNCTION log_super_admin_action(
    _restaurant_id INT,
    _super_admin_id BIGINT,
    _action_type VARCHAR(100),
    _action_details JSONB DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _log_id BIGINT;
BEGIN
    -- Add super admin context to action details
    _action_details := COALESCE(_action_details, '{}'::jsonb) || jsonb_build_object(
        'super_admin_action', true,
        'action_performed_at', NOW(),
        'super_admin_email', (
            SELECT user_email 
            FROM users 
            WHERE id = _super_admin_id
        )
    );

    -- Log the super admin action
    _log_id := log_time_card_action(
        NULL, _restaurant_id, NULL, _action_type,
        _action_details, NULL, _super_admin_id, _ip_address, _user_agent
    );

    RETURN _log_id;
END;
$$ LANGUAGE plpgsql;

-- ========================================================================
-- COMPLIANCE AND AUDIT LOGGING
-- ========================================================================

-- Log compliance violations
CREATE OR REPLACE FUNCTION log_compliance_violation(
    _time_card_id BIGINT,
    _restaurant_id INT,
    _owner_id INT,
    _violation_type VARCHAR(50),
    _violation_details JSONB,
    _detected_by_user BIGINT DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
BEGIN
    _action_details := jsonb_build_object(
        'violation_type', _violation_type,
        'violation_details', _violation_details,
        'detected_at', NOW(),
        'severity', CASE 
            WHEN _violation_type IN ('OVERTIME_VIOLATION', 'BREAK_VIOLATION') THEN 'HIGH'
            WHEN _violation_type IN ('TIME_EDIT', 'PAY_ADJUSTMENT') THEN 'MEDIUM'
            ELSE 'LOW'
        END
    );

    RETURN log_user_time_card_action(
        _time_card_id, _restaurant_id, _owner_id, 'LABOR_LAW_VIOLATION',
        _detected_by_user, _action_details, _ip_address, _user_agent
    );
END;
$$ LANGUAGE plpgsql;

-- ========================================================================
-- USER MANAGEMENT LOGGING FUNCTIONS
-- ========================================================================

-- Log new user creation
CREATE OR REPLACE FUNCTION log_user_creation(
    _created_by_user BIGINT,
    _new_user_id BIGINT,
    _restaurant_id INT,
    _user_data JSONB,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
    _log_id BIGINT;
BEGIN
    _action_details := jsonb_build_object(
        'new_user_email', _user_data->>'user_email',
        'new_user_company_id', _user_data->>'company_id',
        'is_company_admin', (_user_data->>'is_company_admin')::boolean,
        'is_super_admin', (_user_data->>'is_super_admin')::boolean,
        'created_at', NOW(),
        'created_by_user_email', (
            SELECT user_email 
            FROM users 
            WHERE id = _created_by_user
        ),
        'restaurant_name', (
            SELECT restaurant_name 
            FROM restaurants 
            WHERE restaurant_id = _restaurant_id
        ),
        'user_address', _user_data->>'address',
        'user_state', _user_data->>'state',
        'user_zip_code', _user_data->>'zip_code',
        'user_phone', _user_data->>'phone'
    );

    _log_id := log_time_card_action(
        NULL, _restaurant_id, NULL, 'USER_CREATE',
        _action_details, NULL, _created_by_user, _ip_address, _user_agent
    );

    RETURN _log_id;
END;
$$ LANGUAGE plpgsql;

-- Log user updates
CREATE OR REPLACE FUNCTION log_user_update(
    _updated_by_user BIGINT,
    _target_user_id BIGINT,
    _restaurant_id INT,
    _old_data JSONB,
    _new_data JSONB,
    _changed_fields TEXT[],
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
    _log_id BIGINT;
    _field_changes JSONB := '{}'::jsonb;
    _field TEXT;
BEGIN
    -- Build field changes object
    FOREACH _field IN ARRAY _changed_fields
    LOOP
        _field_changes := _field_changes || jsonb_build_object(
            _field, jsonb_build_object(
                'old_value', _old_data->>_field,
                'new_value', _new_data->>_field
            )
        );
    END LOOP;

    _action_details := jsonb_build_object(
        'target_user_email', _old_data->>'user_email',
        'updated_by_user_email', (
            SELECT user_email 
            FROM users 
            WHERE id = _updated_by_user
        ),
        'restaurant_name', (
            SELECT restaurant_name 
            FROM restaurants 
            WHERE restaurant_id = _restaurant_id
        ),
        'field_changes', _field_changes,
        'changed_fields_count', array_length(_changed_fields, 1),
        'updated_at', NOW()
    );

    _log_id := log_time_card_action(
        NULL, _restaurant_id, NULL, 'USER_UPDATE',
        _action_details, NULL, _updated_by_user, _ip_address, _user_agent
    );

    RETURN _log_id;
END;
$$ LANGUAGE plpgsql;

-- Log user deletion
CREATE OR REPLACE FUNCTION log_user_deletion(
    _deleted_by_user BIGINT,
    _target_user_id BIGINT,
    _restaurant_id INT,
    _deletion_reason TEXT DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
    _log_id BIGINT;
BEGIN
    _action_details := jsonb_build_object(
        'deleted_user_email', (
            SELECT user_email 
            FROM users 
            WHERE id = _target_user_id
        ),
        'deleted_by_user_email', (
            SELECT user_email 
            FROM users 
            WHERE id = _deleted_by_user
        ),
        'restaurant_name', (
            SELECT restaurant_name 
            FROM restaurants 
            WHERE restaurant_id = _restaurant_id
        ),
        'deletion_reason', _deletion_reason,
        'deleted_at', NOW(),
        'deleted_user_data', (
            SELECT jsonb_build_object(
                'user_email', user_email,
                'company_id', company_id,
                'is_company_admin', is_company_admin,
                'is_super_admin', is_super_admin,
                'address', address,
                'state', state,
                'zip_code', zip_code,
                'phone', phone,
                'created_at', created_at
            )
            FROM users 
            WHERE id = _target_user_id
        )
    );

    _log_id := log_time_card_action(
        NULL, _restaurant_id, NULL, 'USER_DELETE',
        _action_details, NULL, _deleted_by_user, _ip_address, _user_agent
    );

    RETURN _log_id;
END;
$$ LANGUAGE plpgsql;

-- ========================================================================
-- EMPLOYEE MANAGEMENT LOGGING FUNCTIONS
-- ========================================================================

-- Log new employee creation
CREATE OR REPLACE FUNCTION log_employee_creation(
    _created_by_user BIGINT,
    _new_employee_id INT,
    _restaurant_id INT,
    _employee_data JSONB,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
    _log_id BIGINT;
BEGIN
    _action_details := jsonb_build_object(
        'new_employee_name', (_employee_data->>'first_name') || ' ' || (_employee_data->>'last_name'),
        'new_employee_nickname', _employee_data->>'nickname',
        'access_code', _employee_data->>'access_code',
        'employee_id1', _employee_data->>'id1',
        'employee_id2', _employee_data->>'id2',
        'status', _employee_data->>'status',
        'language_status', _employee_data->>'language_status',
        'w4_status', _employee_data->>'w4_status',
        'hire_date', _employee_data->>'hire_date',
        'birth_date', _employee_data->>'birth_date',
        'created_at', NOW(),
        'created_by_user_email', (
            SELECT user_email 
            FROM users 
            WHERE id = _created_by_user
        ),
        'restaurant_name', (
            SELECT restaurant_name 
            FROM restaurants 
            WHERE restaurant_id = _restaurant_id
        ),
        'job_assignments', jsonb_build_object(
            'job1', _employee_data->>'job1',
            'job2', _employee_data->>'job2',
            'job3', _employee_data->>'job3',
            'job4', _employee_data->>'job4',
            'job5', _employee_data->>'job5',
            'job6', _employee_data->>'job6'
        ),
        'pay_rates', jsonb_build_object(
            'pay_rate1', _employee_data->>'pay_rate1',
            'pay_rate2', _employee_data->>'pay_rate2',
            'pay_rate3', _employee_data->>'pay_rate3',
            'pay_rate4', _employee_data->>'pay_rate4',
            'pay_rate5', _employee_data->>'pay_rate5',
            'pay_rate6', _employee_data->>'pay_rate6'
        ),
        'contact_info', jsonb_build_object(
            'address', _employee_data->>'address',
            'city', _employee_data->>'city',
            'state', _employee_data->>'state',
            'zip_code', _employee_data->>'zip_code',
            'phone1', _employee_data->>'phone1',
            'phone2', _employee_data->>'phone2',
            'email_address', _employee_data->>'email_address',
            'emergency_contact', _employee_data->>'emergency_contact'
        )
    );

    _log_id := log_time_card_action(
        NULL, _restaurant_id, NULL, 'EMPLOYEE_CREATE',
        _action_details, NULL, _created_by_user, _ip_address, _user_agent
    );

    RETURN _log_id;
END;
$$ LANGUAGE plpgsql;

-- Log employee updates
CREATE OR REPLACE FUNCTION log_employee_update(
    _updated_by_user BIGINT,
    _target_employee_id INT,
    _restaurant_id INT,
    _old_data JSONB,
    _new_data JSONB,
    _changed_fields TEXT[],
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
    _log_id BIGINT;
    _field_changes JSONB := '{}'::jsonb;
    _field TEXT;
BEGIN
    -- Build field changes object
    FOREACH _field IN ARRAY _changed_fields
    LOOP
        _field_changes := _field_changes || jsonb_build_object(
            _field, jsonb_build_object(
                'old_value', _old_data->>_field,
                'new_value', _new_data->>_field
            )
        );
    END LOOP;

    _action_details := jsonb_build_object(
        'target_employee_name', (_old_data->>'first_name') || ' ' || (_old_data->>'last_name'),
        'target_employee_id', _target_employee_id,
        'updated_by_user_email', (
            SELECT user_email 
            FROM users 
            WHERE id = _updated_by_user
        ),
        'restaurant_name', (
            SELECT restaurant_name 
            FROM restaurants 
            WHERE restaurant_id = _restaurant_id
        ),
        'field_changes', _field_changes,
        'changed_fields_count', array_length(_changed_fields, 1),
        'updated_at', NOW(),
        'impact_assessment', CASE 
            WHEN _field = ANY(ARRAY['pay_rate1', 'pay_rate2', 'pay_rate3', 'pay_rate4', 'pay_rate5', 'pay_rate6']) 
            THEN 'PAY_IMPACT'
            WHEN _field = ANY(ARRAY['job1', 'job2', 'job3', 'job4', 'job5', 'job6']) 
            THEN 'JOB_IMPACT'
            WHEN _field = ANY(ARRAY['status', 'termination_date', 'termination_id']) 
            THEN 'STATUS_IMPACT'
            ELSE 'GENERAL_IMPACT'
        END
    );

    _log_id := log_time_card_action(
        NULL, _restaurant_id, NULL, 'EMPLOYEE_UPDATE',
        _action_details, NULL, _updated_by_user, _ip_address, _user_agent
    );

    RETURN _log_id;
END;
$$ LANGUAGE plpgsql;

-- Log employee termination
CREATE OR REPLACE FUNCTION log_employee_termination(
    _terminated_by_user BIGINT,
    _target_employee_id INT,
    _restaurant_id INT,
    _termination_data JSONB,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
    _log_id BIGINT;
BEGIN
    _action_details := jsonb_build_object(
        'terminated_employee_name', (_termination_data->>'first_name') || ' ' || (_termination_data->>'last_name'),
        'terminated_employee_id', _target_employee_id,
        'terminated_by_user_email', (
            SELECT user_email 
            FROM users 
            WHERE id = _terminated_by_user
        ),
        'restaurant_name', (
            SELECT restaurant_name 
            FROM restaurants 
            WHERE restaurant_id = _restaurant_id
        ),
        'termination_date', _termination_data->>'termination_date',
        'termination_reason_id', _termination_data->>'termination_id',
        'termination_reason_name', (
            SELECT name 
            FROM termination_reasons 
            WHERE termination_reasons_id = (_termination_data->>'termination_id')::int
        ),
        'termination_reason_text', (
            SELECT reason 
            FROM termination_reasons 
            WHERE termination_reasons_id = (_termination_data->>'termination_id')::int
        ),
        'employee_hire_date', _termination_data->>'hire_date',
        'employee_tenure_days', (
            CASE 
                WHEN _termination_data->>'hire_date' IS NOT NULL AND _termination_data->>'termination_date' IS NOT NULL
                THEN EXTRACT(DAY FROM (_termination_data->>'termination_date')::date - (_termination_data->>'hire_date')::date)
                ELSE NULL
            END
        ),
        'terminated_at', NOW()
    );

    _log_id := log_time_card_action(
        NULL, _restaurant_id, NULL, 'EMPLOYEE_TERMINATION',
        _action_details, NULL, _terminated_by_user, _ip_address, _user_agent
    );

    RETURN _log_id;
END;
$$ LANGUAGE plpgsql;

-- Log employee reactivation
CREATE OR REPLACE FUNCTION log_employee_reactivation(
    _reactivated_by_user BIGINT,
    _target_employee_id INT,
    _restaurant_id INT,
    _reactivation_reason TEXT DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
    _action_details JSONB;
    _log_id BIGINT;
BEGIN
    _action_details := jsonb_build_object(
        'reactivated_employee_name', (
            SELECT first_name || ' ' || last_name 
            FROM employees 
            WHERE employee_id = _target_employee_id
        ),
        'reactivated_employee_id', _target_employee_id,
        'reactivated_by_user_email', (
            SELECT user_email 
            FROM users 
            WHERE id = _reactivated_by_user
        ),
        'restaurant_name', (
            SELECT restaurant_name 
            FROM restaurants 
            WHERE restaurant_id = _restaurant_id
        ),
        'reactivation_reason', _reactivation_reason,
        'reactivated_at', NOW(),
        'previous_termination_date', (
            SELECT termination_date 
            FROM employees 
            WHERE employee_id = _target_employee_id
        )
    );

    _log_id := log_time_card_action(
        NULL, _restaurant_id, NULL, 'EMPLOYEE_REACTIVATION',
        _action_details, NULL, _reactivated_by_user, _ip_address, _user_agent
    );

    RETURN _log_id;
END;
$$ LANGUAGE plpgsql; 