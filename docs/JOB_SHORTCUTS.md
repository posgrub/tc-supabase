# Job Shortcuts Feature

## Overview
The Job Shortcuts feature allows administrators to configure the 8 most commonly worked shifts for each job position. These shortcuts serve as default clock in and clock out times when creating employee schedules.

## Purpose
- **Streamline Scheduling**: Pre-configure common shift times for each job type
- **Reduce Data Entry**: Avoid repeatedly entering the same shift times
- **Consistency**: Ensure consistent shift patterns across similar job positions
- **Efficiency**: Speed up the schedule creation process

## Database Schema
The shortcuts are stored in the `jobs` table with the following fields:

```sql
shortcut1_clock_in    TEXT DEFAULT ''
shortcut1_clock_out   TEXT DEFAULT ''
shortcut2_clock_in    TEXT DEFAULT ''
shortcut2_clock_out   TEXT DEFAULT ''
shortcut3_clock_in    TEXT DEFAULT ''
shortcut3_clock_out   TEXT DEFAULT ''
shortcut4_clock_in    TEXT DEFAULT ''
shortcut4_clock_out   TEXT DEFAULT ''
shortcut5_clock_in    TEXT DEFAULT ''
shortcut5_clock_out   TEXT DEFAULT ''
shortcut6_clock_in    TEXT DEFAULT ''
shortcut6_clock_out   TEXT DEFAULT ''
shortcut7_clock_in    TEXT DEFAULT ''
shortcut7_clock_out   TEXT DEFAULT ''
shortcut8_clock_in    TEXT DEFAULT ''
shortcut8_clock_out   TEXT DEFAULT ''
```

## Time Format
- **Format**: "HH:MM AM/PM" (12-hour format)
- **Examples**: 
  - "10:30 AM"
  - "4:30 PM" (leading zero optional)
  - "11:59 PM"
  - "12:00 AM"
- **Validation**: The system enforces this format with both frontend and database constraints
- **Rules**:
  - Hours: 1-12 (no leading zero required)
  - Minutes: 00-59 (leading zero required for single digits)
  - AM/PM: Must be exactly "AM" or "PM" (case sensitive)

## Usage

### 1. Configure Job Shortcuts
1. Navigate to **Jobs** page (`/dashboard/jobs`)
2. Select a job to edit
3. Scroll to the **Shortcuts** section
4. Enter the 8 most common shift times for that job
5. Save the job

### 2. Example Shortcuts for Different Job Types

#### Server Job
- **Shortcut 1**: 10:30 AM - 04:30 PM (Lunch shift)
- **Shortcut 2**: 11:00 AM - 05:00 PM (Lunch shift)
- **Shortcut 3**: 04:30 PM - 10:00 PM (Dinner shift)
- **Shortcut 4**: 05:00 PM - 11:59 PM (Dinner shift)

#### Bartender Job
- **Shortcut 1**: 04:00 PM - 12:00 AM (Evening shift)
- **Shortcut 2**: 05:00 PM - 01:00 AM (Late evening)
- **Shortcut 3**: 06:00 PM - 02:00 AM (Night shift)
- **Shortcut 4**: 07:00 PM - 03:00 AM (Late night)

#### Manager Job
- **Shortcut 1**: 09:00 AM - 05:00 PM (Day shift)
- **Shortcut 2**: 10:00 AM - 06:00 PM (Day shift)
- **Shortcut 3**: 02:00 PM - 10:00 PM (Evening shift)
- **Shortcut 4**: 03:00 PM - 11:00 PM (Evening shift)

## Integration with Scheduling System
When the scheduling system is implemented, these shortcuts will be used to:

1. **Auto-populate Schedule Forms**: Pre-fill clock in/out times when creating schedules
2. **Quick Schedule Creation**: Allow managers to quickly select from predefined shifts
3. **Consistency**: Ensure all employees in the same job have consistent shift patterns
4. **Efficiency**: Reduce the time needed to create and manage schedules

## Migration
For existing databases, run the migration script:

```sql
-- Run the migration file
\i migrations/add_job_shortcuts.sql
```

This will:
- Add the shortcuts columns to the jobs table
- Populate existing jobs with sample shortcut data
- Add documentation comments to the database

## Best Practices

### 1. Naming Convention
- Use consistent time formats (HH:MM AM/PM)
- Avoid leading zeros (use "9:00 AM" not "09:00 AM")

### 2. Shift Organization
- **Shortcuts 1-4**: Most common shifts (fill these first)
- **Shortcuts 5-8**: Less common or seasonal shifts
- Leave unused shortcuts empty

### 3. Job-Specific Patterns
- **Day Jobs**: Focus on morning/afternoon shifts
- **Evening Jobs**: Focus on afternoon/evening shifts
- **24/7 Jobs**: Include overnight shifts

### 4. Regular Updates
- Review shortcuts quarterly
- Update based on seasonal changes
- Adjust based on business needs

## Future Enhancements
- **Time Zone Support**: Handle multiple time zones
- **Seasonal Shortcuts**: Different shortcuts for different seasons
- **Shift Templates**: Reusable shortcut sets across multiple jobs
- **Validation**: Ensure clock out time is after clock in time
- **Bulk Import**: Import shortcuts from CSV files

## Technical Notes
- Shortcuts are stored as text fields for flexibility
- Empty shortcuts are treated as unused
- The system validates time format on both frontend and backend
- Shortcuts are job-specific and restaurant-specific
- Changes to shortcuts require job update permissions

## Validation

### Frontend Validation
- Real-time format checking as users type
- Visual feedback with red borders and error messages
- Prevents form submission with invalid formats
- Helpful placeholder text and format examples

### Backend Validation
- Database-level check constraints using regex patterns
- Ensures data integrity at the database level
- Prevents invalid data from being stored
- Consistent validation across all applications

### Regex Pattern
The validation uses this regex pattern:
```regex
^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$
```

**Breakdown:**
- `^` - Start of string
- `(1[0-2]|0?[1-9])` - Hours: 1-12 (with optional leading zero)
- `:` - Colon separator
- `([0-5][0-9])` - Minutes: 00-59
- ` ` - Space separator
- `(AM|PM)` - AM or PM (case sensitive)
- `$` - End of string
