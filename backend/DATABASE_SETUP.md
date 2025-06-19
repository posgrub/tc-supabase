# Database Setup Guide

## Overview

This project uses Prisma ORM for database management, but Prisma doesn't handle complex database features like triggers, stored procedures, and functions. This guide explains how to set up the complete database with all required functionality.

## Why Prisma Doesn't Create Triggers/Procedures

Prisma is designed as an ORM (Object-Relational Mapping) tool and has limitations:

1. **Schema Focus**: Prisma only handles basic schema elements (tables, indexes, foreign keys)
2. **No Complex Logic**: Doesn't support triggers, stored procedures, or functions
3. **Migration Limitations**: Can't handle PostgreSQL-specific features
4. **Limited Constraints**: Doesn't support CHECK constraints and other database-level validations

## Database Setup Process

### Step 1: Prisma Migration
First, run Prisma migrations to create the basic schema:

```bash
npm run db:migrate
```

This creates:
- Tables
- Indexes
- Foreign keys
- Basic constraints

### Step 2: Post-Migration Setup
After Prisma migration, run the post-migration script to add complex database logic:

```bash
npm run db:post-migrate
```

This adds:
- Triggers
- Stored procedures/functions
- Complex constraints
- Default data population logic
- Database-level validations

### Step 3: Complete Setup (Recommended)
Run both steps together:

```bash
npm run db:setup
```

## What the Post-Migration Script Does

### Files Executed in Order:

1. **`functions.sql`** - Creates database functions
2. **`triggers.sql`** - Creates database triggers
3. **`indexes.sql`** - Creates additional indexes
4. **`constraints.sql`** - Adds CHECK constraints and validations

### Functions Created
1. **`set_updated_at()`** - Automatically updates `updated_at` timestamps
2. **`populate_defaults(restaurant_id)`** - Populates default data for new restaurants
3. **`trg_populate_on_restaurant_insert()`** - Trigger function for restaurant creation
4. **`prevent_super_admin_deletion()`** - Prevents deletion of super admin users

### Triggers Created
1. **`trg_populate_defaults_after_insert`** - Populates defaults when restaurant is created
2. **`trg_users_updated`** - Updates timestamp on user changes
3. **`trg_companies_updated`** - Updates timestamp on company changes
4. **`trg_restaurants_updated`** - Updates timestamp on restaurant changes
5. **`trg_employees_updated`** - Updates timestamp on employee changes
6. **`trg_time_cards_updated`** - Updates timestamp on time card changes
7. **`trg_general_settings_updated`** - Updates timestamp on settings changes
8. **`trg_prevent_super_admin_deletion`** - Prevents super admin deletion

### Constraints Added
1. **restaurant_settings**:
   - `automatic_clock_out` time range validation
   - `continuous_length` range (1-999)
   - `bi_monthly_start_date` range (1-28)
   - `bi_monthly_end_date` range (1-28)

2. **labor_groups**:
   - `labor_group_number` range (1-20)

3. **skills**:
   - `skill_number` range (1-20)

4. **termination_reasons**:
   - `termination_reason_number` range (1-20)

5. **jobs**:
   - `job_number` range (1-64)
   - `labor_group_number` range (1-20)
   - Various grace period and break duration ranges (0-999)

6. **employees**:
   - `access_code` format validation (4 digits)
   - `w4_allowances` range (>= 0)

7. **users**:
   - `user_email` format validation

### Default Data Populated
When a new restaurant is created, the system automatically creates:
- Labor groups (FOH, BOH, Management + 17 more)
- Skills (Cook, Server, Bartender + 17 more)
- Termination reasons (Late, Rude, Theft + 17 more)
- Jobs (Server, Manager, Bartender + 61 more)
- Test employee (John Doe with PIN 1234)
- Restaurant settings record

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run db:migrate` | Run Prisma migrations only |
| `npm run db:post-migrate` | Run post-migration script only |
| `npm run db:setup` | Run both migration and post-migration |
| `npm run db:reset` | Reset database (destructive) |
| `npm run db:seed` | Run Prisma seed script |

## Troubleshooting

### Common Issues

1. **Post-migration fails**
   - Check database connection
   - Ensure Prisma migration completed successfully
   - Check for syntax errors in SQL files

2. **Triggers not working**
   - Verify post-migration script ran successfully
   - Check PostgreSQL logs for errors
   - Ensure functions exist in database

3. **Default data not populated**
   - Check if trigger exists: `SELECT * FROM information_schema.triggers WHERE trigger_name = 'trg_populate_defaults_after_insert';`
   - Verify function exists: `SELECT * FROM information_schema.routines WHERE routine_name = 'populate_defaults';`

4. **Constraints not applied**
   - Check if constraints exist: `SELECT constraint_name, table_name FROM information_schema.table_constraints WHERE constraint_type = 'CHECK';`
   - Verify constraints file was executed

### Verification Commands

```sql
-- Check if triggers exist
SELECT trigger_name, event_manipulation, event_object_table 
FROM information_schema.triggers 
WHERE trigger_schema = 'public';

-- Check if functions exist
SELECT routine_name, routine_type 
FROM information_schema.routines 
WHERE routine_schema = 'public';

-- Check if constraints exist
SELECT constraint_name, table_name, constraint_type
FROM information_schema.table_constraints 
WHERE constraint_schema = 'public' AND constraint_type = 'CHECK';

-- Check default data
SELECT * FROM labor_groups WHERE restaurant_id = 1;
SELECT * FROM skills WHERE restaurant_id = 1;
SELECT * FROM termination_reasons WHERE restaurant_id = 1;
SELECT * FROM jobs WHERE restaurant_id = 1;
SELECT * FROM employees WHERE restaurant_id = 1;
```

## Development Workflow

### For New Features
1. Update Prisma schema (`prisma/schema.prisma`)
2. Generate migration: `npx prisma migrate dev --name feature_name`
3. Update post-migration scripts if needed
4. Run setup: `npm run db:setup`

### For Production Deployment
1. Run migrations: `npm run db:migrate`
2. Run post-migration: `npm run db:post-migrate`
3. Verify setup with verification commands

## Important Notes

1. **Always run post-migration after Prisma migrations**
2. **Post-migration script is idempotent** - safe to run multiple times
3. **Backup database before running migrations in production**
4. **Test migrations in development environment first**
5. **Monitor PostgreSQL logs for any errors**
6. **Constraints ensure data integrity at the database level**

## File Structure

```
backend/
├── prisma/
│   ├── schema.prisma          # Prisma schema
│   ├── functions.sql          # Database functions
│   ├── triggers.sql           # Database triggers
│   ├── indexes.sql            # Additional indexes
│   ├── constraints.sql        # CHECK constraints and validations
│   └── migrations/            # Prisma migrations
├── scripts/
│   └── run-post-migration.js  # Post-migration runner
└── DATABASE_SETUP.md          # This file
```

## Security Considerations

1. **Database credentials** should be stored in environment variables
2. **Post-migration scripts** contain sensitive business logic
3. **Triggers and functions** should be reviewed for security implications
4. **Default data** should be appropriate for your environment
5. **Constraints** help prevent invalid data entry 