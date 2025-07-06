# Time Card Logs Implementation

## Overview
The Time Card Logs page provides comprehensive audit logging for all time card activities and system actions. This implementation follows the existing application patterns and port configuration.

## Features Implemented

### ✅ Backend API (`backend/src/routes/time-card-logs.ts`)
- **GET `/time-card-logs/:restaurantId`** - Fetch logs with filtering and pagination
- **GET `/time-card-logs/:restaurantId/:logId`** - Get specific log details
- **Permission-based access** using `can_view_audit_logs` and `can_edit_audit_logs`
- **Comprehensive filtering** by employee, action type, date range, and time card ID
- **Pagination support** with configurable page size
- **Related data inclusion** (employee details, time card info, user info)

### ✅ Frontend Page (`frontend/pages/dashboard/time-card-logs.tsx`)
- **Permission-based access** using `PermissionPageTemplate`
- **Advanced filtering interface** with dropdowns and date pickers
- **Responsive table design** with action type color coding
- **Pagination controls** with page navigation
- **View-only mode** for users with only view permissions
- **Real-time data fetching** with loading states

### ✅ Navigation Integration
- **Added to sidebar** in `frontend/components/layout/DashboardLayout.tsx`
- **Permission-based visibility** using `can_view_audit_logs`
- **Icon integration** using Lucide React `FileText` icon

## Database Schema

### Time Card Logs Table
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

### Action Types Supported
- `CLOCK_IN` - Employee clock in
- `CLOCK_OUT` - Employee clock out
- `BREAK1_START` - First break start
- `BREAK1_END` - First break end
- `BREAK2_START` - Second break start
- `BREAK2_END` - Second break end
- `TIME_CARD_EDIT` - Time card modifications
- `TIME_CARD_DELETE` - Time card deletions
- `TIME_CARD_RESTORE` - Time card restorations
- `PERMISSION_CHANGE` - User permission changes
- `ACCESS_DENIED` - Access denied attempts
- And many more comprehensive action types

## API Endpoints

### Get Logs with Filtering
```
GET /api/time-card-logs/:restaurantId
```

**Query Parameters:**
- `employeeId` - Filter by specific employee
- `actionType` - Filter by action type
- `startDate` - Filter from date (YYYY-MM-DD)
- `endDate` - Filter to date (YYYY-MM-DD)
- `timeCardId` - Filter by specific time card
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 50)

**Response:**
```json
{
  "logs": [
    {
      "log_id": "1",
      "time_card_id": "123",
      "restaurant_id": 1,
      "owner_id": 1,
      "action_type": "CLOCK_IN",
      "action_details": {},
      "created_at": "2024-01-01T10:00:00Z",
      "created_by_employee": null,
      "created_by_user": "1",
      "ip_address": "192.168.1.1",
      "user_agent": "Mozilla/5.0...",
      "owner": {
        "first_name": "John",
        "last_name": "Doe",
        "nickname": "Johnny",
        "employee_id": 1
      },
      "time_card": {
        "time_card_id": "123",
        "time_in": "2024-01-01T10:00:00Z",
        "time_out": null,
        "total_time": null
      },
      "created_by_usr": {
        "user_email": "admin@example.com"
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 150,
    "totalPages": 3
  },
  "filters": {
    "actionTypes": ["CLOCK_IN", "CLOCK_OUT", "BREAK1_START"],
    "employees": [
      {
        "employee_id": 1,
        "first_name": "John",
        "last_name": "Doe",
        "nickname": "Johnny"
      }
    ]
  }
}
```

### Get Specific Log Details
```
GET /api/time-card-logs/:restaurantId/:logId
```

**Response:** Detailed log information with all related data

## Frontend Features

### Filtering Interface
- **Employee Dropdown** - Filter by specific employees
- **Action Type Dropdown** - Filter by action types
- **Date Range Picker** - Filter by date range
- **Clear Filters Button** - Reset all filters

### Table Display
- **Date/Time Column** - Formatted timestamp
- **Employee Column** - Employee name and nickname
- **Action Column** - Color-coded action type badges
- **Time Card Column** - Time card ID and time range
- **Performed By Column** - User email or employee ID
- **IP Address Column** - IP address of the action

### Color Coding
- **Green** - Clock in, restore actions
- **Red** - Clock out, delete, access denied
- **Blue** - Break actions
- **Yellow** - Edit actions
- **Purple** - Permission changes
- **Gray** - Default for other actions

### Pagination
- **Page Navigation** - Previous/Next buttons
- **Page Information** - Current page and total pages
- **Results Count** - Showing X to Y of Z results

## Permission System

### Required Permissions
- **View Access:** `can_view_audit_logs`
- **Edit Access:** `can_edit_audit_logs`

### Permission Behavior
- **View Only:** Users can see logs but cannot interact with filters
- **Full Access:** Users can view and filter logs
- **No Access:** Page is hidden from navigation

## Port Configuration Compliance

### Backend API
- **Port:** 3001 (consistent with existing backend)
- **Route:** `/time-card-logs` (follows existing patterns)
- **Authentication:** JWT token required
- **CORS:** Handled by existing proxy setup

### Frontend Integration
- **Port:** 3000 (Next.js default)
- **API Calls:** Use `/api/time-card-logs` (proxied to backend)
- **Navigation:** Integrated into existing sidebar
- **Styling:** Consistent with existing UI components

## Security Features

### Authentication & Authorization
- ✅ JWT token validation
- ✅ Restaurant access verification
- ✅ Permission-based access control
- ✅ Super admin override

### Data Protection
- ✅ IP address logging
- ✅ User agent tracking
- ✅ Action details in JSONB format
- ✅ Comprehensive audit trail

### Input Validation
- ✅ Date range validation
- ✅ Employee ID validation
- ✅ Action type validation
- ✅ Pagination limits

## Usage Examples

### Viewing All Logs
1. Navigate to "Time Card Logs" in sidebar
2. Page loads with all logs for current restaurant
3. Use pagination to browse through results

### Filtering by Employee
1. Select employee from dropdown
2. Page automatically refreshes with filtered results
3. Clear filters to return to all logs

### Filtering by Date Range
1. Set start and end dates
2. View logs within specified period
3. Combine with other filters for precise results

### Filtering by Action Type
1. Select action type from dropdown
2. View specific types of activities
3. Useful for compliance and audit purposes

## Integration Points

### Existing Systems
- **Time Cards Module** - Logs time card operations
- **Punch In/Out Module** - Logs clock in/out activities
- **User Management** - Logs permission changes
- **Employee Management** - Logs employee-related actions

### Future Enhancements
- **Export Functionality** - CSV/Excel export
- **Advanced Search** - Full-text search capabilities
- **Real-time Updates** - WebSocket integration
- **Alert System** - Notifications for specific actions

## Performance Considerations

### Database Optimization
- **Indexes:** Existing indexes on restaurant_id, created_at
- **Pagination:** Limits result set size
- **Filtering:** Efficient WHERE clauses
- **Relationships:** Optimized JOIN queries

### Frontend Optimization
- **Lazy Loading:** Load data on demand
- **Debounced Filtering:** Reduce API calls
- **Caching:** Browser-level caching
- **Responsive Design:** Mobile-friendly interface

## Testing Recommendations

### Backend Testing
- **Unit Tests** - API endpoint functionality
- **Integration Tests** - Database operations
- **Permission Tests** - Access control validation
- **Performance Tests** - Large dataset handling

### Frontend Testing
- **Component Tests** - UI component functionality
- **Integration Tests** - API integration
- **User Acceptance Tests** - End-to-end workflows
- **Accessibility Tests** - Screen reader compatibility

## Deployment Notes

### Environment Variables
- **Database Connection** - Uses existing DATABASE_URL
- **JWT Secret** - Uses existing JWT_SECRET
- **API URL** - Uses existing NEXT_PUBLIC_API_URL

### Dependencies
- **Backend:** No additional dependencies required
- **Frontend:** Uses existing UI components and libraries
- **Database:** Uses existing Prisma schema

### Migration
- **No Migration Required** - Table already exists in schema
- **Data Population** - Logs are automatically created by existing functionality
- **Permission Setup** - Uses existing audit log permissions

## Conclusion

The Time Card Logs implementation provides a comprehensive audit trail system that:
- ✅ Follows existing application patterns
- ✅ Maintains security and permission standards
- ✅ Provides intuitive user interface
- ✅ Scales with application growth
- ✅ Integrates seamlessly with existing modules

This implementation enhances the application's compliance capabilities and provides administrators with detailed insights into system activities. 