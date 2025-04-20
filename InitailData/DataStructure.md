# Time Clock Database Structure

## 1. Core Business Entities

### 1.1 Companies
- **Description**: Represents a business entity that can own multiple restaurants
- **Key Fields**:
  - `company_id`: Unique identifier
  - `company_name`: Legal business name
  - `created_at`, `updated_at`: Timestamps for record keeping

### 1.2 Restaurants
- **Description**: Individual restaurant locations owned by a company
- **Key Fields**:
  - `restaurant_id`: Unique identifier
  - `company_id`: Reference to parent company
  - `restaurant_name`: Location name
  - `created_at`, `updated_at`: Timestamps for record keeping

### 1.3 Users
- **Description**: System users with various access levels
- **Key Fields**:
  - `id`: Unique identifier
  - `user_email`: Login email (unique)
  - `company_id`: Associated company
  - `is_company_admin`: Company-level admin privileges
  - `is_super_admin`: System-wide admin privileges
  - `created_at`, `updated_at`: Timestamps for record keeping

## 2. Access Control

### 2.1 User Restaurant Access
- **Description**: Defines user permissions for specific restaurants
- **Key Fields**:
  - `access_id`: Unique identifier
  - `user_id`: Reference to user
  - `restaurant_id`: Reference to restaurant
  - Permission flags:
    - `can_edit_users`: User management
    - `can_edit_labor`: Labor management
    - `can_edit_settings`: Restaurant settings
    - `can_edit_skills`: Skills management
    - `can_edit_termination_reasons`: Termination reasons
    - `can_edit_time_cards`: Time card management
    - `can_edit_employees`: Employee management

## 3. Configuration Settings

### 3.1 General Settings
- **Description**: Company-wide configuration
- **Key Fields**:
  - `setting_id`: Unique identifier
  - `company_id`: Reference to company
  - `enable_audit_logs`: Audit logging toggle
  - `updated_at`: Last modification timestamp

### 3.2 Restaurant Settings
- **Description**: Restaurant-specific configuration
- **Key Fields**:
  - `restaurant_settings_id`: Unique identifier
  - `restaurant_id`: Reference to restaurant
  - Payroll settings:
    - `payroll_type`: Continuous or BiMonthly
    - `continuous_start_date`: Start date for continuous payroll
    - `bi_monthly_start_date`: Start date for bi-monthly payroll
  - Overtime settings:
    - `overtime_daily_hours`: Daily overtime threshold
    - `overtime_double_hours`: Double time threshold
    - `overtime_weekly_hours`: Weekly overtime threshold
  - Time settings:
    - `time_zone`: Restaurant timezone
    - `automatic_clock_out`: Auto clock-out time

## 4. Labor Management

### 4.1 Labor Groups
- **Description**: Categorization of job types (e.g., FOH, BOH, Management)
- **Key Fields**:
  - `id`: Unique identifier
  - `labor_group_number`: Group number (1-20)
  - `restaurant_id`: Reference to restaurant
  - `name`: Group name

### 4.2 Jobs
- **Description**: Specific job positions within labor groups
- **Key Fields**:
  - `jobs_id`: Unique identifier
  - `job_number`: Job number (1-64)
  - `restaurant_id`: Reference to restaurant
  - `labor_group_id`: Reference to labor group
  - `name`: Job title
  - Overtime settings:
    - `overtime_daily`: Daily overtime rate
    - `overtime_double`: Double time rate
    - `overtime_weekly`: Weekly overtime rate
  - Break settings:
    - `break1_duration`, `break2_duration`: Break length
    - `break1_required`, `break2_required`: Required break hours
    - `break1_after`, `break2_after`: Hours before break
  - Status flags:
    - `is_active`: Job status
    - `is_admin`: Administrative role
    - `is_employee`: Employee role

### 4.3 Skills
- **Description**: Employee skill categories
- **Key Fields**:
  - `id`: Unique identifier
  - `skill_number`: Skill number (1-20)
  - `restaurant_id`: Reference to restaurant
  - `name`: Skill name
  - `code`: Skill code

### 4.4 Termination Reasons
- **Description**: Predefined reasons for employee termination
- **Key Fields**:
  - `termination_reasons_id`: Unique identifier
  - `termination_reason_number`: Reason number (1-20)
  - `restaurant_id`: Reference to restaurant
  - `name`: Reason name
  - `reason`: Detailed description

## 5. Enumerated Types

### 5.1 Timezone Types
- **Values**: UTC, US/Eastern, US/Central, US/Mountain, US/Pacific, America/New_York, America/Chicago, America/Denver, America/Los_Angeles

### 5.2 Payroll Types
- **Values**: Continuous, BiMonthly

### 5.3 Employment Status
- **Values**: Active, Inactive, Terminated

### 5.4 W4 Status
- **Values**: Single, Married, Married/Single Rate

### 5.5 Language Status
- **Values**: English, Spanish

### 5.6 Week Days
- **Values**: Mon, Tue, Wed, Thu, Fri, Sat, Sun

### 5.7 Skill Levels
- **Values**: 0-10 (numeric scale)

graph TD
    A[Time Card Form] --> B[Calculate Hours]
    B --> C[Calculate Breaks]
    C --> D[Calculate Overtime]
    D --> E[Calculate Pay]
    E --> F[Save to Database] 