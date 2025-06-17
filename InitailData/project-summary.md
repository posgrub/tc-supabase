# ⏱️ Time Clock Web App - Project Summary

### 📌 Project Overview
This is a full-stack time clock and labor management web application designed for restaurants and small businesses. It enables employee management, job tracking, labor compliance, and timecard data aggregation. The app is backed by a structured PostgreSQL schema and integrates modern web technologies.

The system supports:
- User registration and authentication.
- Auto-creation of a default restaurant if the user has none.
- Triggered population of default labor data for new restaurants.
- Admin dashboard with modular management views.

### 🚀 Tech Stack

### Frontend
- React
- Next.js
- TailwindCSS
- TypeScript
- Lucid Icons

### Backend
- Node.js
- Express
- PostgreSQL
- Prisma ORM
- TypeScript

---

## ⚙️ Core Functionality

### Authentication ✅
- Register and Login pages implemented
- Users are created in the `users` table
- JWT token-based authentication
- Protected routes

### Dashboard Modules (12)
Once logged in and restaurant is associated:

1. Users 🚧
   - Status: Basic page created
   - TODO: Implement CRUD operations, user management

2. Restaurants 🚧
   - Status: Basic page created
   - TODO: Implement restaurant management, settings

3. Restaurant Settings 🚧
   - Status: Basic page created
   - TODO: Implement configuration management

4. User Restaurant Access 🚧
   - Status: Basic page created
   - TODO: Implement permission management

5. Labor Groups 🚧
   - Status: Basic page created
   - TODO: Implement labor group management

6. Skills 🚧
   - Status: Basic page created
   - TODO: Implement skills management

7. Termination Reasons 🚧
   - Status: Basic page created
   - TODO: Implement termination reason management

8. Jobs 🚧
   - Status: Basic page created
   - TODO: Implement job management

9. Employees 🚧
   - Status: Basic page created
   - TODO: Implement employee management

10. Time Cards 🚧
    - Status: Basic page created
    - TODO: Implement time tracking, clock in/out

11. Punch In/Out 🚧
    - Status: In Progress
    - Allows employees to clock in and out using a PIN pad interface.
    - Backend API for PIN authentication and time card creation/updating.
    - Follows the same structure and UI patterns as other dashboard pages.

12. Payroll Reports 🚧
   - Status: Not started
   - TODO: Implement payroll reporting, export, and summary features
   - Allows admins to generate payroll reports for a selected date range, by employee, job, or department. Includes export to CSV/Excel and summary statistics.

---

## 🗃️ Documents

| File                    | Purpose                                |
|-------------------------|----------------------------------------|
| `README.md`             | Project intro, setup, and usage        |
| `TimeClockStructure.txt`| Full folder/file layout (backend/frontend) |
| `User_PasswordDB.txt`   | Dev database credentials               |
| `schema.sql` | PostgreSQL schema with triggers and defaults (must be exact no changing in stransalation)|

---

## 📁 Current File Structure

```
y-Clock-In-Out-app/
│
├── prisma/                   # Prisma ORM
│   ├── schema.prisma         # Prisma schema reflecting your SQL schema
│   └── seed.ts               # Populates database with initial/default data
│
├── backend/                  # Node.js API (Express)
│   ├── server.ts             # Entry point for Express server
│   ├── routes/               # REST API Routes
│   │   ├── auth.ts           # Login/Register endpoints
│   │   ├── users.ts         
│   │   ├── restaurants.ts      
│   │   ├── restaurant-settings.ts
│   │   ├── labor-groups.ts
│   │   ├── skills.ts
│   │   ├── termination-reasonsts
│   │   └── jobs.ts
│   │   ├── employees.ts          # API: CRUD for Employees
│   │   ├── timecards.ts          # API: CRUD for TimeCards
│   │   ├── user-retaurant-settings.ts      
│   │   ├── genaral-settings.ts
│   │   └── general-settings.ts
│   ├── controllers/          # Business logic
│   ├── middleware/           # Auth middleware, error handling
│   └── utils/                # Helper functions, validation, etc.
│
├── frontend/                 # Next.js App
│   ├── pages/                # Next.js routing
│   │   ├── index.tsx         # Login Page
│   │   ├── register.tsx      # Register Page
│   │   └── dashboard/        # Protected pages after login
│   │       ├── index.tsx     # Landing with sidebar
│   │       ├── users.tsx     # Users Management
│   │       ├── restaurants.tsx # Restaurants Management
│   │       ├── restaurant-settings.tsx # Restaurant Settings
│   │       ├── labor-groups.tsx # Labor Groups
│   │       ├── skills.tsx    # Skills Management
│   │       ├── termination-reasons.tsx # Termination Reasons
│   │       └── jobs.tsx      # Jobs Management
│   │       ├── employees.tsx # Employee Management
│   │       ├── timecards.tsx # Time Cards
│   │       ├── punch-in-out.tsx # Punch In/Out page
│   │       ├── user-restaurant-settings.tsx # User Restaurant Access
│   │       └── general-settings.tsx # General Settings: Company Settings
│   │       └── payroll-reports.tsx # Payroll Reports Page
│   ├── components/           # Reusable UI components
│   │   ├── auth/            # Authentication components
│   │   ├── layout/          # Layout components
│   │   └── ui/              # UI components
│   │   ├── restaurant/PinPad.tsx   # Pin pad component for entering PINs
│   ├── context/             # Auth and app-wide context
│   ├── styles/              # Global and module styles
│   └── utils/               # API calls, helpers
│
├── .env                      # Environment variables
├── package.json
├── README.md
└── tsconfig.json             # TypeScript config



```

---

## 🔐 Database Info (Dev)
- Name: `tcdb1`
- User: `postgres`
- Password: `Mojo&&75`

## 📊 Progress Tracking

### Completed ✅
- Backend setup with Express and TypeScript
- Database schema implementation
- Authentication system
- Frontend basic structure
- All module pages created
- Protected routes implementation
- Dashboard layout with navigation

### In Progress 🚧
- Module functionality implementation
- API endpoints for each module
- Frontend components for each module

### Pending 📋
- User management implementation
- Restaurant management implementation
- Employee management implementation
- Time tracking implementation
- Settings management implementation
- Testing and validation
- Documentation
- Punch In/Out page and pin pad component
