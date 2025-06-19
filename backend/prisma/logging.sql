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
        
        -- Compliance and reporting
        'COMPLIANCE_CHECK', 'AUDIT_LOG', 'REPORT_GENERATION',
        'LABOR_LAW_VIOLATION', 'OVERTIME_WARNING',
        
        -- Error handling
        'ERROR_LOG', 'VALIDATION_FAILURE', 'SYSTEM_ERROR',
        'DUPLICATE_ENTRY', 'INVALID_DATA'
    ) THEN
        RAISE EXCEPTION 'Invalid action_type: %. Valid types: CLOCK_IN, CLOCK_OUT, BREAK1_START, BREAK1_END, TIME_CARD_EDIT, TIME_CARD_DELETE, etc.', _action_type;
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