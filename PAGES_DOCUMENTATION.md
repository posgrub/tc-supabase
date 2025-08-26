# Working Pages Documentation

## Overview
This document outlines all the working pages in the application, from users to employees. Each section includes the page's purpose, key components, functionality, and corresponding backend routes.

## Pages

### 1. Users Page (`/dashboard/users`)
- **Location**: `frontend/pages/dashboard/users.tsx`
- **Backend Routes**: `backend/routes/users.ts`
- **Purpose**: Manage user accounts and permissions
- **Key Components**:
  - `ProtectedRoute` - Ensures authenticated access
  - `UsersTable` - Displays and manages user data
  - `Card` - UI container for content
  - `Button` - Action buttons
- **Features**:
  - View user list
  - Add/Edit/Delete users
  - Manage user permissions
  - User access control

### 2. Restaurants Page (`/dashboard/restaurants`)
- **Location**: `frontend/pages/dashboard/restaurants.tsx`
- **Backend Routes**: `backend/routes/restaurants.ts`
- **Purpose**: Manage restaurant locations
- **Key Components**:
  - `ProtectedRoute` - Authentication wrapper
  - `RestaurantsTable` - Restaurant data management
  - `Card` - UI container
- **Features**:
  - View restaurant list
  - Add/Edit/Delete restaurants
  - Restaurant settings management

### 3. Restaurant Settings Page (`/dashboard/restaurant-settings`)
- **Location**: `frontend/pages/dashboard/restaurant-settings.tsx`
- **Backend Routes**: `backend/routes/restaurant-settings.ts`
- **Purpose**: Configure restaurant-specific settings
- **Key Components**:
  - `ProtectedRoute` - Authentication wrapper
  - `RestaurantSettingsForm` - Settings management form
  - `Card` - UI container
- **Features**:
  - Configure payroll settings
  - Set time zone
  - Manage overtime rules with tooltips
  - Configure break settings
  - Format location information
  - Manage employee ID masks

### 4. Labor Groups Page (`/dashboard/labor-groups`)
- **Location**: `frontend/pages/dashboard/labor-groups.tsx`
- **Backend Routes**: `backend/routes/labor-groups.ts`
- **Purpose**: Manage labor group classifications
- **Key Components**:
  - `ProtectedRoute` - Authentication wrapper
  - `LaborGroupsForm` - Labor group management form
- **Features**:
  - Create/Edit labor groups
  - Assign employees to groups
  - Track labor costs

### 5. Skills Page (`/dashboard/skills`)
- **Location**: `frontend/pages/dashboard/skills.tsx`
- **Backend Routes**: `backend/routes/skills.ts`
- **Purpose**: Manage employee skills and certifications
- **Key Components**:
  - `ProtectedRoute` - Authentication wrapper
  - `SkillsForm` - Skills management form with compact layout
- **Features**:
  - Define skill categories
  - Track employee certifications
  - Manage skill levels
  - Compact, scrollable layout
  - Enhanced form validation
  - Improved error handling

### 6. Termination Reasons Page (`/dashboard/termination-reasons`)
- **Location**: `frontend/pages/dashboard/termination-reasons.tsx`
- **Backend Routes**: `backend/routes/termination-reasons.ts`
- **Purpose**: Manage employee termination reasons
- **Key Components**:
  - `ProtectedRoute` - Authentication wrapper
  - `TerminationReasonsForm` - Termination reasons management with compact layout
- **Features**:
  - Define termination reasons
  - Track employee terminations
  - Generate termination reports
  - Compact, scrollable layout
  - Enhanced form validation
  - Improved error handling

### 7. Jobs Page (`/dashboard/jobs`)
- **Location**: `frontend/pages/dashboard/jobs.tsx`
- **Backend Routes**: `backend/routes/jobs.ts`
- **Purpose**: Manage job positions and roles
- **Key Components**:
  - `ProtectedRoute` - Authentication wrapper
  - `JobsForm` - Job management form
- **Features**:
  - Create/Edit job positions
  - Set pay rates
  - Define job requirements
  - Assign employees to jobs
  - Configure grace periods for clock in/out
  - Set break requirements and durations
  - Configure overtime rates and rules
  - **Shortcuts**: Configure 8 most common shift times for scheduling

### 8. Employees Page (`/dashboard/employees`)
- **Location**: `frontend/pages/dashboard/employees.tsx`
- **Backend Routes**: `backend/routes/employees.ts`
- **Purpose**: Manage employee information and records
- **Key Components**:
  - `ProtectedRoute` - Authentication wrapper
  - `EmployeesForm` - Employee management form
- **Features**:
  - Add/Edit employee information
  - Manage employee jobs and pay rates
  - Track employee status
  - Handle terminations
  - Manage certifications
  - Track W4 information

### 9. User Restaurant Access Page (`/dashboard/user-restaurant-access`)
- **Location**: `frontend/pages/dashboard/user-restaurant-access.tsx`
- **Backend Routes**: `backend/routes/user-restaurant-access.ts`
- **Purpose**: Manage user access to restaurants
- **Key Components**:
  - `ProtectedRoute` - Authentication wrapper
  - `UserRestaurantAccessSplitView` - Access management interface
- **Features**:
  - Assign restaurants to users
  - Manage permissions
  - Detailed troubleshooting
  - Automatic success message clearing
  - Enhanced error handling
  - Proper authentication token management

### 12. Punch In/Out Page (`/dashboard/punch-in-out`)
- **Location**: `frontend/pages/dashboard/punch-in-out.tsx`
- **Pin Pad Component**: `frontend/components/restaurant/PinPad.tsx`
- **Backend Routes**: `backend/routes/timecards.ts` (API for PIN-based clock in/out)
- **Purpose**: Allow employees to clock in and out using a number pin pad
- **Key Components**:
  - `PinPad` - Number pad for PIN entry
  - `ClockInOutForm` - Handles PIN submission and clock in/out logic
  - `Card` - UI container
- **Features**:
  - Enter PIN to clock in/out
  - Error handling for invalid PINs
  - Success/failure notifications
  - Secure PIN entry

### 13. Payroll Reports Page (`/dashboard/payroll-reports`)
- **Location**: `frontend/pages/dashboard/payroll-reports.tsx`
- **Backend Routes**: `backend/routes/timecards.ts` (for payroll data export and summary)
- **Purpose**: Generate and export payroll reports for a selected date range, by employee, job, or department.
- **Key Components**:
  - `ProtectedRoute` - Authentication wrapper
  - `PayrollReportsForm` - Payroll report generation and export
  - `Card` - UI container
- **Features**:
  - Select date range for payroll
  - Filter by employee, job, or department
  - View payroll summary (hours, pay, overtime)
  - Export payroll data to CSV/Excel
  - Downloadable reports
  - Print-friendly summary

## Backend Structure
The backend follows a RESTful API architecture with the following structure:
```
backend/
├── server.ts             # Entry point for Express server
├── prisma/               # Prisma ORM
│   ├── schema.prisma     # Database schema definitions
│   └── seed.ts           # Database seeding and initialization
├── routes/               # REST API Routes
│   ├── auth.ts           # Login/Register endpoints
│   ├── users.ts          # User management
│   ├── restaurants.ts    # Restaurant management
│   ├── restaurant-settings.ts  # Restaurant settings
│   ├── labor-groups.ts   # Labor groups
│   ├── skills.ts         # Skills management
│   ├── termination-reasons.ts  # Termination reasons
│   ├── jobs.ts           # Job management
│   ├── employees.ts      # Employee management
│   ├── timecards.ts      # Time card management
│   ├── user-restaurant-access.ts  # User restaurant access
│   └── general-settings.ts  # General settings
├── controllers/          # Business logic
├── middleware/           # Auth middleware, error handling
└── utils/                # Helper functions, validation
```

## Frontend Structure
The frontend is built with Next.js and follows this structure:
```
frontend/
├── pages/                # Next.js routing
│   ├── index.tsx         # Login Page
│   ├── register.tsx      # Register Page
│   └── dashboard/        # Protected pages after login
│       ├── index.tsx     # Landing with sidebar
│       ├── users.tsx     # User management
│       ├── restaurants.tsx  # Restaurant management
│       ├── restaurant-settings.tsx  # Restaurant settings
│       ├── labor-groups.tsx  # Labor groups
│       ├── skills.tsx    # Skills management
│       ├── termination-reasons.tsx  # Termination reasons
│       ├── jobs.tsx      # Job management
│       ├── employees.tsx # Employee management
│       ├── timecards.tsx # Time card management
│       ├── user-restaurant-access.tsx  # User restaurant access
│       └── general-settings.tsx  # General settings
├── components/           # Reusable UI components
│   ├── auth/            # Authentication components
│   ├── restaurant/      # Restaurant-specific components
│   ├── common/          # Shared components
│   └── layout/          # Layout components
├── context/             # React context providers
│   ├── AuthContext.tsx  # Authentication context
│   └── AppContext.tsx   # Application-wide context
├── styles/              # Global and module styles
└── utils/               # Helper functions and API calls
```

## Prisma ORM Structure
The Prisma ORM manages database operations with the following schema:
```
prisma/
├── schema.prisma        # Database schema definitions
│   ├── User            # User model
│   ├── Restaurant      # Restaurant model
│   ├── RestaurantSettings  # Restaurant settings
│   ├── LaborGroup      # Labor groups
│   ├── Skill           # Skills
│   ├── TerminationReason  # Termination reasons
│   ├── Job             # Jobs
│   ├── Employee        # Employees
│   ├── TimeCard        # Time cards
│   ├── UserRestaurantAccess  # User restaurant access
│   └── GeneralSettings # General settings
└── seed.ts             # Database seeding
```

### Prisma Models and Their Functions

1. **User Model**
   - Manages user accounts and authentication
   - Handles user permissions and roles
   - Stores user profile information

2. **Restaurant Model**
   - Stores restaurant information
   - Manages restaurant locations
   - Links to restaurant settings

3. **RestaurantSettings Model**
   - Stores restaurant-specific configurations
   - Manages payroll settings
   - Handles overtime rules
   - Stores location information

4. **LaborGroup Model**
   - Manages labor group classifications
   - Links to jobs and employees
   - Tracks labor costs

5. **Skill Model**
   - Manages employee skills
   - Tracks certifications
   - Links to employees

6. **TerminationReason Model**
   - Stores termination reasons
   - Links to employee terminations
   - Manages termination reports

7. **Job Model**
   - Manages job positions
   - Stores pay rates
   - Links to employees
   - Manages job requirements

8. **Employee Model**
   - Stores employee information
   - Manages job assignments
   - Tracks employee status
   - Handles W4 information

9. **TimeCard Model**
   - Manages clock-in/out records
   - Calculates hours worked
   - Tracks overtime
   - Manages breaks

10. **UserRestaurantAccess Model**
    - Manages user access to restaurants
    - Stores permission settings
    - Links users to restaurants

11. **GeneralSettings Model**
    - Stores company-wide settings
    - Manages global configurations
    - Handles system defaults

## Common Components
All pages share these common elements:
- Authentication protection via `ProtectedRoute`
- Consistent UI components (Card, Button, etc.)
- Error handling
- Loading states
- Permission-based access control
- Tooltips and help text
- Compact, scrollable layouts where applicable

## Data Flow
1. Pages fetch data from the backend API
2. Data is processed and displayed in forms/tables
3. User actions trigger API calls to update data
4. Success/error messages are displayed via toast notifications
5. Automatic message clearing for better UX

## Security
- All pages are protected by authentication
- User permissions are checked before allowing actions
- API calls include authentication tokens
- Sensitive data is handled securely
- Proper token management and validation

## Error Handling
- Form validation
- API error handling
- User-friendly error messages
- Graceful fallbacks for failed operations
- Detailed troubleshooting where needed 