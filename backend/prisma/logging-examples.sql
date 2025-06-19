-- ========================================================================
-- COMPREHENSIVE LOGGING EXAMPLES
-- ========================================================================
-- This file demonstrates how to use all the enhanced logging functions
-- for various time card operations and scenarios

-- ========================================================================
-- 1. EMPLOYEE ACTIONS (PIN-BASED)
-- ========================================================================

-- Employee clocks in
SELECT log_employee_time_card_action(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id (employee_id)
    'CLOCK_IN',             -- action_type
    '{"clock_in_time": "2024-01-15 08:00:00", "job_id": 1, "pay_rate": 15.00}'::jsonb,
    '192.168.1.100',        -- ip_address
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' -- user_agent
);

-- Employee clocks out
SELECT log_employee_time_card_action(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id
    'CLOCK_OUT',            -- action_type
    '{"clock_out_time": "2024-01-15 17:00:00", "total_hours": 9.0}'::jsonb,
    '192.168.1.100',        -- ip_address
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' -- user_agent
);

-- Employee starts break 1
SELECT log_break_operation(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id
    1,                      -- break_number
    'START',                -- operation
    456,                    -- performed_by_employee
    NULL,                   -- performed_by_user
    '12:00:00',             -- break_time
    'Lunch break',          -- operation_reason
    '192.168.1.100',        -- ip_address
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' -- user_agent
);

-- Employee ends break 1
SELECT log_break_operation(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id
    1,                      -- break_number
    'END',                  -- operation
    456,                    -- performed_by_employee
    NULL,                   -- performed_by_user
    '12:30:00',             -- break_time
    'Returned from lunch',  -- operation_reason
    '192.168.1.100',        -- ip_address
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' -- user_agent
);

-- ========================================================================
-- 2. ADMIN/MANAGER ACTIONS
-- ========================================================================

-- Admin edits time card time_in
SELECT log_time_card_edit(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id
    789,                    -- edited_by_user
    'time_in',              -- field_name
    '2024-01-15 08:00:00',  -- old_value
    '2024-01-15 08:15:00',  -- new_value
    'Employee was late due to traffic', -- edit_reason
    '192.168.1.50',         -- ip_address
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' -- user_agent
);

-- Admin edits time card time_out
SELECT log_time_card_edit(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id
    789,                    -- edited_by_user
    'time_out',             -- field_name
    '2024-01-15 17:00:00',  -- old_value
    '2024-01-15 16:45:00',  -- new_value
    'Employee left early with permission', -- edit_reason
    '192.168.1.50',         -- ip_address
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' -- user_agent
);

-- Admin edits break time
SELECT log_break_operation(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id
    1,                      -- break_number
    'EDIT',                 -- operation
    NULL,                   -- performed_by_employee
    789,                    -- performed_by_user
    '12:15:00',             -- break_time
    'Corrected break start time', -- operation_reason
    '192.168.1.50',         -- ip_address
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' -- user_agent
);

-- Admin deletes break
SELECT log_break_operation(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id
    2,                      -- break_number
    'DELETE',               -- operation
    NULL,                   -- performed_by_employee
    789,                    -- performed_by_user
    NULL,                   -- break_time
    'Break was not actually taken', -- operation_reason
    '192.168.1.50',         -- ip_address
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' -- user_agent
);

-- Admin deletes entire time card
SELECT log_time_card_deletion(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id
    789,                    -- deleted_by_user
    'Duplicate time card entry', -- deletion_reason
    TRUE,                   -- recovery_available
    '192.168.1.50',         -- ip_address
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' -- user_agent
);

-- Admin restores time card
SELECT log_time_card_restoration(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id
    789,                    -- restored_by_user
    'Time card was accidentally deleted', -- restoration_reason
    '192.168.1.50',         -- ip_address
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' -- user_agent
);

-- Admin changes pay rate
SELECT log_pay_rate_change(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id
    15.00,                  -- old_pay_rate
    16.50,                  -- new_pay_rate
    789,                    -- changed_by_user
    'Promotion to senior position', -- change_reason
    '2024-01-15',           -- effective_date
    '192.168.1.50',         -- ip_address
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' -- user_agent
);

-- Admin changes job assignment
SELECT log_job_change(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id
    1,                      -- old_job_id
    2,                      -- new_job_id
    789,                    -- changed_by_user
    'Switched from server to bartender', -- change_reason
    '192.168.1.50',         -- ip_address
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' -- user_agent
);

-- ========================================================================
-- 3. SYSTEM OPERATIONS
-- ========================================================================

-- Automatic overtime calculation
SELECT log_overtime_calculation(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id
    2.5,                    -- daily_overtime
    5.0,                    -- weekly_overtime
    0.0,                    -- double_overtime
    'AUTOMATIC',            -- calculation_method
    NULL,                   -- calculated_by_user
    '192.168.1.1',          -- ip_address
    'SYSTEM'                -- user_agent
);

-- Manual overtime adjustment
SELECT log_overtime_calculation(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id
    2.0,                    -- daily_overtime
    4.5,                    -- weekly_overtime
    0.0,                    -- double_overtime
    'MANUAL',               -- calculation_method
    789,                    -- calculated_by_user
    '192.168.1.50',         -- ip_address
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' -- user_agent
);

-- System backup operation
SELECT log_system_operation(
    1,                      -- restaurant_id
    'SYSTEM_BACKUP',        -- operation_type
    '{"backup_type": "daily", "backup_size": "2.5GB", "backup_location": "/backups/2024-01-15"}'::jsonb,
    NULL,                   -- system_user_id
    '192.168.1.1'           -- ip_address
);

-- Data export operation
SELECT log_system_operation(
    1,                      -- restaurant_id
    'DATA_EXPORT',          -- operation_type
    '{"export_type": "payroll_report", "date_range": "2024-01-01 to 2024-01-15", "format": "CSV"}'::jsonb,
    789,                    -- system_user_id
    '192.168.1.50'          -- ip_address
);

-- ========================================================================
-- 4. BULK OPERATIONS
-- ========================================================================

-- Bulk time card approval
SELECT log_bulk_operation(
    1,                      -- restaurant_id
    'BULK_APPROVAL',        -- operation_type
    ARRAY[123, 124, 125, 126, 127], -- affected_time_cards
    789,                    -- performed_by_user
    '{"approved_count": 5, "rejected_count": 0, "approval_date": "2024-01-15"}'::jsonb,
    '192.168.1.50',         -- ip_address
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' -- user_agent
);

-- Bulk pay rate update
SELECT log_bulk_operation(
    1,                      -- restaurant_id
    'BULK_PAY_RATE_UPDATE', -- operation_type
    ARRAY[123, 124, 125],   -- affected_time_cards
    789,                    -- performed_by_user
    '{"old_rate": 15.00, "new_rate": 16.00, "affected_employees": 3}'::jsonb,
    '192.168.1.50',         -- ip_address
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' -- user_agent
);

-- ========================================================================
-- 5. COMPLIANCE AND AUDIT
-- ========================================================================

-- Log overtime violation
SELECT log_compliance_violation(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id
    'OVERTIME_VIOLATION',   -- violation_type
    '{"weekly_hours": 45.5, "overtime_limit": 40.0, "violation_hours": 5.5}'::jsonb,
    789,                    -- detected_by_user
    '192.168.1.50',         -- ip_address
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' -- user_agent
);

-- Log break violation
SELECT log_compliance_violation(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id
    'BREAK_VIOLATION',      -- violation_type
    '{"required_break_time": 30, "actual_break_time": 15, "violation_minutes": 15}'::jsonb,
    789,                    -- detected_by_user
    '192.168.1.50',         -- ip_address
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' -- user_agent
);

-- ========================================================================
-- 6. ERROR HANDLING
-- ========================================================================

-- Log validation failure
SELECT log_time_card_action(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id
    'VALIDATION_FAILURE',   -- action_type
    '{"field": "time_in", "error": "Time cannot be in the future", "attempted_value": "2024-12-31 08:00:00"}'::jsonb,
    NULL,                   -- created_by_employee
    789,                    -- created_by_user
    '192.168.1.50',         -- ip_address
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' -- user_agent
);

-- Log system error
SELECT log_time_card_action(
    123,                    -- time_card_id
    1,                      -- restaurant_id
    456,                    -- owner_id
    'SYSTEM_ERROR',         -- action_type
    '{"error_code": "DB_CONNECTION_FAILED", "error_message": "Database connection timeout", "retry_count": 3}'::jsonb,
    NULL,                   -- created_by_employee
    NULL,                   -- created_by_user
    '192.168.1.1',          -- ip_address
    'SYSTEM'                -- user_agent
);

-- ========================================================================
-- 7. QUERYING LOGS
-- ========================================================================

-- Get all logs for a specific time card
SELECT 
    tcl.log_id,
    tcl.action_type,
    tcl.created_at,
    tcl.action_details,
    e.first_name || ' ' || e.last_name as employee_name,
    u.user_email as user_email,
    tcl.ip_address,
    tcl.user_agent
FROM time_card_logs tcl
LEFT JOIN employees e ON tcl.created_by_employee = e.employee_id
LEFT JOIN users u ON tcl.created_by_user = u.id
WHERE tcl.time_card_id = 123
ORDER BY tcl.created_at DESC;

-- Get all deletion logs with recovery information
SELECT 
    tcl.log_id,
    tcl.time_card_id,
    tcl.created_at,
    tcl.action_details->>'deletion_reason' as deletion_reason,
    tcl.action_details->>'recovery_available' as recovery_available,
    tcl.action_details->'time_card_data' as time_card_data,
    u.user_email as deleted_by
FROM time_card_logs tcl
LEFT JOIN users u ON tcl.created_by_user = u.id
WHERE tcl.action_type = 'TIME_CARD_DELETE'
ORDER BY tcl.created_at DESC;

-- Get all break operations for an employee
SELECT 
    tcl.log_id,
    tcl.time_card_id,
    tcl.action_type,
    tcl.created_at,
    tcl.action_details->>'break_number' as break_number,
    tcl.action_details->>'operation' as operation,
    tcl.action_details->>'break_time' as break_time,
    tcl.action_details->>'operation_reason' as reason,
    CASE 
        WHEN tcl.created_by_employee IS NOT NULL THEN 'Employee'
        ELSE 'Admin/Manager'
    END as performed_by
FROM time_card_logs tcl
WHERE tcl.owner_id = 456 
AND tcl.action_type LIKE 'BREAK%'
ORDER BY tcl.created_at DESC;

-- Get all pay rate changes
SELECT 
    tcl.log_id,
    tcl.time_card_id,
    tcl.created_at,
    tcl.action_details->>'old_pay_rate' as old_rate,
    tcl.action_details->>'new_pay_rate' as new_rate,
    tcl.action_details->>'pay_rate_difference' as difference,
    tcl.action_details->>'change_reason' as reason,
    u.user_email as changed_by
FROM time_card_logs tcl
LEFT JOIN users u ON tcl.created_by_user = u.id
WHERE tcl.action_type = 'PAY_RATE_CHANGE'
ORDER BY tcl.created_at DESC;

-- Get compliance violations
SELECT 
    tcl.log_id,
    tcl.time_card_id,
    tcl.created_at,
    tcl.action_details->>'violation_type' as violation_type,
    tcl.action_details->>'severity' as severity,
    tcl.action_details->'violation_details' as details,
    u.user_email as detected_by
FROM time_card_logs tcl
LEFT JOIN users u ON tcl.created_by_user = u.id
WHERE tcl.action_type = 'LABOR_LAW_VIOLATION'
ORDER BY tcl.created_at DESC;

-- Get bulk operations
SELECT 
    tcl.log_id,
    tcl.created_at,
    tcl.action_details->>'operation_type' as operation_type,
    tcl.action_details->>'affected_time_cards_count' as affected_count,
    tcl.action_details->'operation_summary' as summary,
    u.user_email as performed_by
FROM time_card_logs tcl
LEFT JOIN users u ON tcl.created_by_user = u.id
WHERE tcl.action_type = 'BULK_OPERATION'
ORDER BY tcl.created_at DESC;

-- ========================================================================
-- 8. AUDIT TRAIL QUERIES
-- ========================================================================

-- Complete audit trail for a time card
WITH time_card_history AS (
    SELECT 
        tcl.log_id,
        tcl.action_type,
        tcl.created_at,
        tcl.action_details,
        CASE 
            WHEN tcl.created_by_employee IS NOT NULL THEN 
                (SELECT first_name || ' ' || last_name FROM employees WHERE employee_id = tcl.created_by_employee)
            WHEN tcl.created_by_user IS NOT NULL THEN 
                (SELECT user_email FROM users WHERE id = tcl.created_by_user)
            ELSE 'System'
        END as performed_by,
        tcl.ip_address,
        tcl.user_agent
    FROM time_card_logs tcl
    WHERE tcl.time_card_id = 123
)
SELECT 
    log_id,
    action_type,
    created_at,
    performed_by,
    ip_address,
    action_details
FROM time_card_history
ORDER BY created_at;

-- Employee activity summary
SELECT 
    e.first_name || ' ' || e.last_name as employee_name,
    COUNT(*) as total_actions,
    COUNT(CASE WHEN tcl.action_type LIKE 'CLOCK%' THEN 1 END) as clock_actions,
    COUNT(CASE WHEN tcl.action_type LIKE 'BREAK%' THEN 1 END) as break_actions,
    COUNT(CASE WHEN tcl.action_type LIKE '%EDIT%' THEN 1 END) as edit_actions,
    COUNT(CASE WHEN tcl.action_type LIKE '%DELETE%' THEN 1 END) as delete_actions,
    MAX(tcl.created_at) as last_activity
FROM time_card_logs tcl
JOIN employees e ON tcl.owner_id = e.employee_id
WHERE tcl.owner_id = 456
GROUP BY e.employee_id, e.first_name, e.last_name;

-- Restaurant activity summary
SELECT 
    r.restaurant_name,
    COUNT(*) as total_logs,
    COUNT(DISTINCT tcl.owner_id) as active_employees,
    COUNT(DISTINCT tcl.created_by_user) as active_users,
    COUNT(CASE WHEN tcl.action_type LIKE 'CLOCK%' THEN 1 END) as clock_actions,
    COUNT(CASE WHEN tcl.action_type LIKE '%EDIT%' THEN 1 END) as edit_actions,
    COUNT(CASE WHEN tcl.action_type LIKE '%DELETE%' THEN 1 END) as delete_actions,
    COUNT(CASE WHEN tcl.action_type = 'LABOR_LAW_VIOLATION' THEN 1 END) as violations,
    MAX(tcl.created_at) as last_activity
FROM time_card_logs tcl
JOIN restaurants r ON tcl.restaurant_id = r.restaurant_id
WHERE tcl.restaurant_id = 1
AND tcl.created_at >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY r.restaurant_id, r.restaurant_name; 