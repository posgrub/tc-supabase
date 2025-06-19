# Enhanced Time Card Logging System

## Overview

The enhanced logging system provides comprehensive audit trails for all time card operations, including employee actions (PIN-based), admin/manager actions, system operations, and compliance tracking. This system ensures complete transparency and accountability for all time card modifications.

## Key Features

### 🔍 **Comprehensive Action Tracking**
- **Employee Actions**: Clock in/out, break management, PIN-based operations
- **Admin Actions**: Time card edits, deletions, restorations, pay rate changes
- **System Operations**: Automatic calculations, backups, data exports
- **Compliance**: Labor law violations, overtime warnings, audit trails

### 📊 **Rich Context Information**
- **Before/After Values**: Track exact changes made to time cards
- **IP Addresses**: Record source of all actions for security
- **User Agents**: Track browser/device information
- **Timestamps**: Precise timing of all operations
- **Reasons**: Document why changes were made

### 🛡️ **Security & Compliance**
- **Audit Trails**: Complete history of all modifications
- **Recovery Information**: Track deleted items with restoration capability
- **Violation Detection**: Monitor labor law compliance
- **Access Control**: Distinguish between employee and admin actions

## Database Schema

### `time_card_logs` Table

```sql
CREATE TABLE time_card_logs (
    log_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    time_card_id BIGINT REFERENCES time_cards(time_card_id),
    restaurant_id INT NOT NULL REFERENCES restaurants(restaurant_id),
    owner_id INT REFERENCES employees(employee_id),
    action_type VARCHAR(50) NOT NULL,
    action_details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by_employee INT REFERENCES employees(employee_id),
    created_by_user BIGINT REFERENCES users(id),
    ip_address VARCHAR(45),
    user_agent TEXT
);
```

## Core Functions

### 1. Main Logging Function

```sql
log_time_card_action(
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
```

**Purpose**: Central function for logging all time card actions with validation.

### 2. Employee Action Logging

```sql
log_employee_time_card_action(
    _time_card_id BIGINT,
    _restaurant_id INT,
    _owner_id INT,
    _action_type VARCHAR(50),
    _action_details JSONB DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
```

**Purpose**: Log actions performed by employees using PIN authentication.

### 3. User Action Logging

```sql
log_user_time_card_action(
    _time_card_id BIGINT,
    _restaurant_id INT,
    _owner_id INT,
    _action_type VARCHAR(50),
    _user_id BIGINT,
    _action_details JSONB DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
```

**Purpose**: Log actions performed by admins/managers.

## Specialized Functions

### Time Card Management

#### Deletion Logging
```sql
log_time_card_deletion(
    _time_card_id BIGINT,
    _restaurant_id INT,
    _owner_id INT,
    _deleted_by_user BIGINT,
    _deletion_reason TEXT DEFAULT NULL,
    _recovery_available BOOLEAN DEFAULT TRUE,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
```

**Features**:
- Captures time card data before deletion
- Records deletion reason
- Tracks recovery availability
- Links to restoration operations

#### Restoration Logging
```sql
log_time_card_restoration(
    _time_card_id BIGINT,
    _restaurant_id INT,
    _owner_id INT,
    _restored_by_user BIGINT,
    _restoration_reason TEXT DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
```

**Features**:
- Links to original deletion log
- Records restoration reason
- Tracks who performed restoration

#### Edit Logging
```sql
log_time_card_edit(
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
```

**Features**:
- Before/after value comparison
- Impact assessment (TIME_IMPACT, PAY_IMPACT, MINOR_IMPACT)
- Edit reason documentation

### Break Management

```sql
log_break_operation(
    _time_card_id BIGINT,
    _restaurant_id INT,
    _owner_id INT,
    _break_number INT,
    _operation VARCHAR(20),
    _performed_by_employee INT DEFAULT NULL,
    _performed_by_user BIGINT DEFAULT NULL,
    _break_time TIME DEFAULT NULL,
    _operation_reason TEXT DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
```

**Operations**: START, END, EDIT, DELETE
**Break Numbers**: 1 or 2

### Pay Rate & Job Changes

#### Pay Rate Changes
```sql
log_pay_rate_change(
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
```

**Features**:
- Calculates pay rate difference
- Records effective date
- Documents change reason

#### Job Changes
```sql
log_job_change(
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
```

**Features**:
- Records job names (not just IDs)
- Documents change reason
- Tracks impact on pay calculations

### System Operations

#### Overtime Calculations
```sql
log_overtime_calculation(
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
```

**Features**:
- Tracks calculation method (AUTOMATIC/MANUAL)
- Records restaurant settings used
- Documents overtime breakdown

#### System Operations
```sql
log_system_operation(
    _restaurant_id INT,
    _operation_type VARCHAR(50),
    _operation_details JSONB,
    _system_user_id BIGINT DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL
)
```

**Operation Types**: SYSTEM_BACKUP, SYSTEM_RESTORE, DATA_IMPORT, DATA_EXPORT, SCHEDULED_TASK

### Bulk Operations

```sql
log_bulk_operation(
    _restaurant_id INT,
    _operation_type VARCHAR(50),
    _affected_time_cards INT[],
    _performed_by_user BIGINT,
    _operation_summary JSONB,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
```

**Features**:
- Tracks multiple time cards affected
- Records operation summary
- Documents bulk action details

### Compliance & Audit

#### Compliance Violations
```sql
log_compliance_violation(
    _time_card_id BIGINT,
    _restaurant_id INT,
    _owner_id INT,
    _violation_type VARCHAR(50),
    _violation_details JSONB,
    _detected_by_user BIGINT DEFAULT NULL,
    _ip_address VARCHAR(45) DEFAULT NULL,
    _user_agent TEXT DEFAULT NULL
)
```

**Violation Types**: OVERTIME_VIOLATION, BREAK_VIOLATION, TIME_EDIT, PAY_ADJUSTMENT
**Severity Levels**: HIGH, MEDIUM, LOW

## Action Types

### Basic Operations
- `CLOCK_IN`, `CLOCK_OUT`, `AUTO_CLOCK_OUT`

### Break Operations
- `BREAK1_START`, `BREAK1_END`, `BREAK2_START`, `BREAK2_END`
- `BREAK1_EDIT`, `BREAK2_EDIT`, `BREAK1_DELETE`, `BREAK2_DELETE`

### Time Card Management
- `TIME_CARD_CREATE`, `TIME_CARD_EDIT`, `TIME_CARD_DELETE`, `TIME_CARD_RESTORE`
- `TIME_CARD_APPROVE`, `TIME_CARD_REJECT`, `TIME_CARD_LOCK`, `TIME_CARD_UNLOCK`

### Time Adjustments
- `TIME_IN_EDIT`, `TIME_OUT_EDIT`, `TIME_ADJUSTMENT`, `OVERTIME_ADJUSTMENT`
- `PAY_RATE_CHANGE`, `JOB_CHANGE`, `SCHEDULE_CHANGE`

### Calculations
- `OVERTIME_CALCULATION`, `PAY_CALCULATION`, `BREAK_CALCULATION`
- `AUTOMATIC_PROCESSING`, `MANUAL_PROCESSING`

### System Operations
- `SYSTEM_BACKUP`, `SYSTEM_RESTORE`, `DATA_IMPORT`, `DATA_EXPORT`
- `BULK_OPERATION`, `SCHEDULED_TASK`

### Administrative
- `ADMIN_OVERRIDE`, `PERMISSION_CHANGE`, `SETTING_CHANGE`
- `EMPLOYEE_ACCESS_CHANGE`, `RESTAURANT_ACCESS_CHANGE`

### Compliance
- `COMPLIANCE_CHECK`, `AUDIT_LOG`, `REPORT_GENERATION`
- `LABOR_LAW_VIOLATION`, `OVERTIME_WARNING`

### Error Handling
- `ERROR_LOG`, `VALIDATION_FAILURE`, `SYSTEM_ERROR`
- `DUPLICATE_ENTRY`, `INVALID_DATA`

## Usage Examples

### Employee Clock In
```sql
SELECT log_employee_time_card_action(
    123, 1, 456, 'CLOCK_IN',
    '{"clock_in_time": "2024-01-15 08:00:00", "job_id": 1, "pay_rate": 15.00}'::jsonb,
    '192.168.1.100',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
);
```

### Admin Edits Time Card
```sql
SELECT log_time_card_edit(
    123, 1, 456, 789, 'time_in',
    '2024-01-15 08:00:00', '2024-01-15 08:15:00',
    'Employee was late due to traffic',
    '192.168.1.50',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'
);
```

### Admin Deletes Time Card
```sql
SELECT log_time_card_deletion(
    123, 1, 456, 789,
    'Duplicate time card entry',
    TRUE,
    '192.168.1.50',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'
);
```

### Break Operation
```sql
SELECT log_break_operation(
    123, 1, 456, 1, 'START',
    456, NULL, '12:00:00', 'Lunch break',
    '192.168.1.100',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
);
```

## Querying Logs

### Complete Audit Trail
```sql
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
ORDER BY tcl.created_at;
```

### Employee Activity Summary
```sql
SELECT 
    e.first_name || ' ' || e.last_name as employee_name,
    COUNT(*) as total_actions,
    COUNT(CASE WHEN tcl.action_type LIKE 'CLOCK%' THEN 1 END) as clock_actions,
    COUNT(CASE WHEN tcl.action_type LIKE 'BREAK%' THEN 1 END) as break_actions,
    COUNT(CASE WHEN tcl.action_type LIKE '%EDIT%' THEN 1 END) as edit_actions,
    MAX(tcl.created_at) as last_activity
FROM time_card_logs tcl
JOIN employees e ON tcl.owner_id = e.employee_id
WHERE tcl.owner_id = 456
GROUP BY e.employee_id, e.first_name, e.last_name;
```

### Compliance Violations
```sql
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
```

## Benefits

### 🔒 **Security & Compliance**
- Complete audit trails for regulatory compliance
- IP address tracking for security investigations
- User agent logging for fraud detection
- Recovery information for accidental deletions

### 📈 **Operational Insights**
- Employee activity patterns
- System usage statistics
- Error tracking and resolution
- Performance monitoring

### 🛠️ **Troubleshooting**
- Detailed change history
- Before/after comparisons
- Reason documentation
- Impact assessment

### 📊 **Reporting**
- Compliance reports
- Activity summaries
- Violation tracking
- Audit reports

## Integration

### Backend API Integration
The logging functions can be called from your backend API routes to automatically log all time card operations:

```javascript
// Example: Log time card edit in API route
const logId = await prisma.$queryRaw`
  SELECT log_time_card_edit(
    ${timeCardId}, ${restaurantId}, ${ownerId}, ${userId},
    ${fieldName}, ${oldValue}, ${newValue}, ${reason},
    ${req.ip}, ${req.get('User-Agent')}
  )
`;
```

### Frontend Integration
The frontend can capture user context and pass it to the backend for logging:

```javascript
// Example: Frontend logging context
const loggingContext = {
  ipAddress: await getClientIP(),
  userAgent: navigator.userAgent,
  timestamp: new Date().toISOString()
};
```

## Best Practices

### 1. **Always Log Actions**
- Log every time card modification
- Include context information
- Document reasons for changes

### 2. **Use Appropriate Functions**
- Use employee functions for PIN-based actions
- Use user functions for admin/manager actions
- Use specialized functions for specific operations

### 3. **Include Context**
- Always include IP addresses
- Record user agents
- Document reasons for changes
- Capture before/after values

### 4. **Regular Monitoring**
- Review compliance violations
- Monitor unusual activity patterns
- Track system errors
- Generate regular audit reports

### 5. **Data Retention**
- Implement log retention policies
- Archive old logs for compliance
- Regular cleanup of old data
- Backup log data regularly

## Conclusion

The enhanced logging system provides a comprehensive audit trail for all time card operations, ensuring transparency, accountability, and compliance. By using the appropriate logging functions and following best practices, you can maintain complete visibility into all time card activities while supporting regulatory requirements and operational needs. 