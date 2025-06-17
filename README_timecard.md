# Time Cards Module Documentation

## Overview
The Time Cards module allows managers to view, add, edit, and delete employee time cards for a selected pay period. It provides robust filtering, validation, and user feedback, and is tightly integrated with your backend and restaurant settings. The module includes PIN-based authentication for employee clock-in/out and comprehensive pay calculations.

---

## Main Features
- View time cards for employees by pay period
- Add, edit, and delete time cards
- Filter employees by status (on clock, off clock, etc.)
- Calculate total hours and breaks
- Prevent overlapping time cards
- Consistent pay period calculation
- PIN-based authentication for clock-in/out
- Comprehensive pay rate calculations
- Overtime calculations (daily, weekly, double)
- Break time validation and tracking
- Pay period-based calculations

---

## Component Structure

```mermaid
graph TD;
  A[TimeCardsForm Component]
  A --> B[Employee List]
  A --> C[Time Cards List]
  A --> D[Time Card Form]
  A --> E[Date Range & Pay Period]
  A --> K[PIN Pad]
  D --> F[Job Selection]
  D --> G[Clock In/Out]
  D --> H[Breaks]
  D --> I[Adjustments]
  D --> J[Summary]
  D --> L[Pay Rate Calculator]
  D --> M[Overtime Calculator]
  K --> N[PIN Validation]
  L --> O[Rate Lookup]
  M --> P[Overtime Rules]
```

---

## Data Flow Diagram

```mermaid
sequenceDiagram
  participant User
  participant TimeCardsForm
  participant BackendAPI
  participant PINPad
  participant PayCalculator
  
  User->>PINPad: Enter PIN
  PINPad->>BackendAPI: Validate PIN
  BackendAPI-->>PINPad: PIN Valid/Invalid
  PINPad-->>TimeCardsForm: Update Status
  
  User->>TimeCardsForm: Select Employee/Date/Action
  TimeCardsForm->>BackendAPI: fetchEmployeesData / fetchTimeCardsData / fetchJobsData
  BackendAPI-->>TimeCardsForm: Data (employees, timecards, jobs)
  
  User->>TimeCardsForm: Fill/Edit Form
  TimeCardsForm->>PayCalculator: Calculate Pay
  PayCalculator->>TimeCardsForm: Pay Details
  TimeCardsForm->>BackendAPI: onSubmit (POST/PUT)
  BackendAPI-->>TimeCardsForm: Success/Error
  
  User->>TimeCardsForm: Delete Time Card
  TimeCardsForm->>BackendAPI: handleDeleteTimeCard (DELETE)
  BackendAPI-->>TimeCardsForm: Success/Error
```

---

## Function Explanations

### Data Fetching
- **fetchEmployeesData**: Loads all employees for the restaurant, filters to active, sets the first as selected.
- **fetchTimeCardsData**: Loads time cards for the selected employee and date range.
- **fetchJobsData**: Loads all jobs for the restaurant.
- **fetchRestaurantSettingsData**: Loads settings for the restaurant (pay period, timezone, etc.).

### PIN Authentication
- **validatePIN**: Validates employee PIN for clock-in/out
- **handlePINSubmit**: Processes PIN submission and updates time card status
- **updateEmployeeStatus**: Updates employee clock status based on PIN validation

### Employee and Job Selection
- **handleEmployeeSelect**: When an employee is selected, loads their jobs and time cards, resets the form.
- **handleJobChange**: Updates the pay rate when a different job is selected.

### Time Card Form Logic
- **calculateTotalHours**: Calculates total hours worked for the time card, subtracting breaks.
- **combineDateAndTime**: Utility to combine a date and time string into an ISO string.
- **validateTimeCardData**: Validates the form data before submitting (required fields, formats, overlap, breaks).
- **checkForOverlappingTimeCards**: Checks if the new/edited time card overlaps with any existing time card for the employee.

### Pay Calculations
- **calculateRegularPay**: Calculates regular time pay based on hours and rate
- **calculateOvertimePay**: Calculates overtime pay (daily, weekly, double)
- **calculateTotalPay**: Combines regular and overtime pay
- **validateBreakTime**: Ensures break times are within allowed limits

### Time Card CRUD Operations
- **onSubmit**: Handles form submission for creating or updating a time card. Validates, prepares data, sends POST/PUT, handles success/error, refreshes list.
- **handleDeleteTimeCard**: Deletes the selected time card. Confirms, sends DELETE, resets form, refreshes list.
- **handleTimeCardClick**: Loads a time card's details into the form for editing.
- **handleAddNewTimeCard**: Prepares the form for adding a new time card.

### Date and Pay Period Utilities
- **calculatePayPeriod**: Calculates the current pay period based on restaurant settings.
- **handleDateChange**: Updates the date/time fields and fetches time cards for the new range.
- **calculateBreakTime**: Calculates the total break time in hours.

---

## Summary Table

| Function Name                | Purpose/Action                                                                 |
|------------------------------|-------------------------------------------------------------------------------|
| fetchEmployeesData           | Fetches and sets employees for the restaurant                                |
| fetchTimeCardsData           | Fetches and sets time cards for selected employee and date range              |
| fetchJobsData                | Fetches and sets jobs for the restaurant                                      |
| fetchRestaurantSettingsData  | Fetches and sets restaurant settings                                          |
| validatePIN                  | Validates employee PIN for clock-in/out                                       |
| handlePINSubmit             | Processes PIN submission and updates time card status                         |
| handleEmployeeSelect         | Handles employee selection, loads jobs and time cards                         |
| handleJobChange              | Updates pay rate when job changes                                             |
| calculateTotalHours          | Calculates total hours worked (minus breaks)                                  |
| combineDateAndTime           | Combines date and time into ISO string                                        |
| validateTimeCardData         | Validates form data before submit                                             |
| checkForOverlappingTimeCards | Checks for overlapping time cards for the employee                            |
| calculateRegularPay          | Calculates regular time pay                                                   |
| calculateOvertimePay         | Calculates overtime pay (daily, weekly, double)                               |
| calculateTotalPay            | Combines regular and overtime pay                                             |
| validateBreakTime            | Validates break times are within limits                                       |
| onSubmit                     | Handles create/update time card                                               |
| handleDeleteTimeCard         | Handles deleting a time card                                                  |
| handleTimeCardClick          | Loads a time card into the form for editing                                   |
| handleAddNewTimeCard         | Prepares form for adding a new time card                                      |
| calculatePayPeriod           | Calculates the current pay period                                             |
| handleDateChange             | Handles date/time changes and fetches new time cards                          |
| calculateBreakTime           | Calculates total break time in hours                                          |

---

## Notes
- All API calls are authenticated and use the current restaurant context.
- The form uses React Hook Form for validation and state management.
- The pay period calculation is shared with the dashboard for consistency.
- Overlap checks prevent double-booking time for employees.
- PIN-based authentication ensures secure clock-in/out.
- Pay calculations include regular time, daily overtime, weekly overtime, and double overtime.
- Break time validation ensures compliance with labor laws.

---

*For further details, see the code in `TimeCardsForm.tsx` and related backend API routes.* 