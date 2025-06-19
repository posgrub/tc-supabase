-- CreateEnum
CREATE TYPE "timezone_type" AS ENUM ('UTC', 'US/Eastern', 'US/Central', 'US/Mountain', 'US/Pacific', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles');

-- CreateEnum
CREATE TYPE "payroll_type" AS ENUM ('Continuous', 'BiMonthly');

-- CreateEnum
CREATE TYPE "employment_status" AS ENUM ('Active', 'Inactive', 'Terminated');

-- CreateEnum
CREATE TYPE "w4_status" AS ENUM ('Single', 'Married', 'Married/Single Rate');

-- CreateEnum
CREATE TYPE "language_status" AS ENUM ('English', 'Spanish');

-- CreateEnum
CREATE TYPE "week_day" AS ENUM ('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun');

-- CreateEnum
CREATE TYPE "skill_level" AS ENUM ('0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10');

-- CreateTable
CREATE TABLE "companies" (
    "company_id" SERIAL NOT NULL,
    "company_name" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("company_id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" BIGSERIAL NOT NULL,
    "user_email" TEXT NOT NULL,
    "company_id" INTEGER,
    "password_hash" TEXT NOT NULL,
    "address" TEXT NOT NULL DEFAULT '',
    "state" TEXT NOT NULL DEFAULT '',
    "zip_code" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',
    "is_company_admin" BOOLEAN NOT NULL DEFAULT false,
    "is_super_admin" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_settings" (
    "setting_id" SERIAL NOT NULL,
    "company_id" INTEGER NOT NULL,
    "enable_audit_logs" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_settings_pkey" PRIMARY KEY ("setting_id")
);

-- CreateTable
CREATE TABLE "restaurants" (
    "restaurant_id" SERIAL NOT NULL,
    "company_id" INTEGER NOT NULL,
    "restaurant_name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "restaurants_pkey" PRIMARY KEY ("restaurant_id")
);

-- CreateTable
CREATE TABLE "restaurant_settings" (
    "restaurant_settings_id" SERIAL NOT NULL,
    "restaurant_id" INTEGER NOT NULL,
    "address" TEXT NOT NULL DEFAULT '',
    "state" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT '',
    "zip_code" TEXT NOT NULL DEFAULT '',
    "employee_id_mask1" TEXT NOT NULL DEFAULT '',
    "employee_id_mask2" TEXT NOT NULL DEFAULT '',
    "id1_mandatory" BOOLEAN NOT NULL DEFAULT false,
    "id2_mandatory" BOOLEAN NOT NULL DEFAULT false,
    "minimum_wage" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "automatic_clock_out" TIME,
    "payroll_type" "payroll_type" NOT NULL DEFAULT 'Continuous',
    "continuous_start_date" TIMESTAMP(3),
    "continuous_length" INTEGER NOT NULL DEFAULT 7,
    "bi_monthly_start_date" INTEGER NOT NULL DEFAULT 1,
    "bi_monthly_end_date" INTEGER NOT NULL DEFAULT 1,
    "bi_monthly_day_of_week" "week_day" NOT NULL DEFAULT 'Mon',
    "overtime_daily_hours" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "overtime_double_hours" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "overtime_weekly_hours" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "overtime_6th_day_rate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "overtime_7th_day_rate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "overtime_weighted_average" BOOLEAN NOT NULL DEFAULT false,
    "certification_name1" TEXT DEFAULT 'Certification Name 1',
    "certification_enforce1" BOOLEAN NOT NULL DEFAULT false,
    "certification_name2" TEXT DEFAULT 'Certification Name 2',
    "certification_enforce2" BOOLEAN NOT NULL DEFAULT false,
    "time_zone" "timezone_type" NOT NULL DEFAULT 'UTC',

    CONSTRAINT "restaurant_settings_pkey" PRIMARY KEY ("restaurant_settings_id")
);

-- CreateTable
CREATE TABLE "user_restaurant_access" (
    "access_id" SERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "restaurant_id" INTEGER NOT NULL,
    "can_edit_users" BOOLEAN NOT NULL DEFAULT false,
    "can_edit_labor" BOOLEAN NOT NULL DEFAULT false,
    "can_edit_settings" BOOLEAN NOT NULL DEFAULT false,
    "can_edit_skills" BOOLEAN NOT NULL DEFAULT false,
    "can_edit_termination_reasons" BOOLEAN NOT NULL DEFAULT false,
    "can_edit_time_cards" BOOLEAN NOT NULL DEFAULT false,
    "can_edit_employees" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "user_restaurant_access_pkey" PRIMARY KEY ("access_id")
);

-- CreateTable
CREATE TABLE "labor_groups" (
    "id" SERIAL NOT NULL,
    "labor_group_number" INTEGER NOT NULL DEFAULT 1,
    "restaurant_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "labor_groups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skills" (
    "id" SERIAL NOT NULL,
    "skill_number" INTEGER NOT NULL DEFAULT 1,
    "restaurant_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "skills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "termination_reasons" (
    "termination_reasons_id" SERIAL NOT NULL,
    "termination_reason_number" INTEGER NOT NULL DEFAULT 1,
    "restaurant_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "reason" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "termination_reasons_pkey" PRIMARY KEY ("termination_reasons_id")
);

-- CreateTable
CREATE TABLE "jobs" (
    "jobs_id" SERIAL NOT NULL,
    "job_number" INTEGER NOT NULL DEFAULT 1,
    "restaurant_id" INTEGER NOT NULL,
    "labor_group_number" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "external_id" TEXT NOT NULL DEFAULT '',
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "overtime_daily" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "overtime_double" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "overtime_weekly" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "overtime_consecutive_day_overtime" BOOLEAN NOT NULL DEFAULT false,
    "overtime_warning_hours" INTEGER NOT NULL DEFAULT 0,
    "grace_periods_early_in" INTEGER NOT NULL DEFAULT 0,
    "grace_periods_early_out" INTEGER NOT NULL DEFAULT 0,
    "grace_periods_late_in" INTEGER NOT NULL DEFAULT 0,
    "grace_periods_late_out" INTEGER NOT NULL DEFAULT 0,
    "break1_duration" INTEGER NOT NULL DEFAULT 0,
    "break2_duration" INTEGER NOT NULL DEFAULT 0,
    "break1_required" INTEGER NOT NULL DEFAULT 0,
    "break2_required" INTEGER NOT NULL DEFAULT 0,
    "break1_after" INTEGER NOT NULL DEFAULT 0,
    "break2_after" INTEGER NOT NULL DEFAULT 0,
    "is_admin" BOOLEAN NOT NULL DEFAULT false,
    "is_employee" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "jobs_pkey" PRIMARY KEY ("jobs_id")
);

-- CreateTable
CREATE TABLE "employees" (
    "employee_id" SERIAL NOT NULL,
    "restaurant_id" INTEGER NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "nickname" TEXT NOT NULL,
    "access_code" VARCHAR(4),
    "id1" TEXT NOT NULL DEFAULT '',
    "id2" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT '',
    "state" TEXT NOT NULL DEFAULT 'TX',
    "zip_code" TEXT NOT NULL DEFAULT '',
    "phone1" TEXT NOT NULL DEFAULT '',
    "phone2" TEXT NOT NULL DEFAULT '',
    "emergency_contact" TEXT NOT NULL DEFAULT '',
    "email_address" TEXT NOT NULL DEFAULT '',
    "birth_date" TIMESTAMP(3),
    "hire_date" TIMESTAMP(3),
    "last_raise_date" TIMESTAMP(3),
    "termination_date" TIMESTAMP(3),
    "termination_id" INTEGER,
    "status" "employment_status" NOT NULL DEFAULT 'Active',
    "language_status" "language_status" NOT NULL DEFAULT 'English',
    "w4_status" "w4_status" NOT NULL DEFAULT 'Single',
    "w4_amount" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "w4_allowances" INTEGER NOT NULL DEFAULT 0,
    "salary_day" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "cert_date1" TIMESTAMP(3),
    "cert_date2" TIMESTAMP(3),
    "require_card" BOOLEAN NOT NULL DEFAULT false,
    "clock_in_out" BOOLEAN NOT NULL DEFAULT false,
    "job1" INTEGER NOT NULL,
    "job2" INTEGER,
    "job3" INTEGER,
    "job4" INTEGER,
    "job5" INTEGER,
    "job6" INTEGER,
    "pay_rate1" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "pay_rate2" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "pay_rate3" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "pay_rate4" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "pay_rate5" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "pay_rate6" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "level1" "skill_level" NOT NULL DEFAULT '0',
    "level2" "skill_level" NOT NULL DEFAULT '0',
    "level3" "skill_level" NOT NULL DEFAULT '0',
    "level4" "skill_level" NOT NULL DEFAULT '0',
    "level5" "skill_level" NOT NULL DEFAULT '0',
    "level6" "skill_level" NOT NULL DEFAULT '0',
    "level7" "skill_level" NOT NULL DEFAULT '0',
    "level8" "skill_level" NOT NULL DEFAULT '0',
    "level9" "skill_level" NOT NULL DEFAULT '0',
    "level10" "skill_level" NOT NULL DEFAULT '0',
    "level11" "skill_level" NOT NULL DEFAULT '0',
    "level12" "skill_level" NOT NULL DEFAULT '0',
    "level13" "skill_level" NOT NULL DEFAULT '0',
    "level14" "skill_level" NOT NULL DEFAULT '0',
    "level15" "skill_level" NOT NULL DEFAULT '0',
    "level16" "skill_level" NOT NULL DEFAULT '0',
    "level17" "skill_level" NOT NULL DEFAULT '0',
    "level18" "skill_level" NOT NULL DEFAULT '0',
    "level19" "skill_level" NOT NULL DEFAULT '0',
    "level20" "skill_level" NOT NULL DEFAULT '0',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "employees_pkey" PRIMARY KEY ("employee_id")
);

-- CreateTable
CREATE TABLE "time_cards" (
    "time_card_id" BIGSERIAL NOT NULL,
    "restaurant_id" INTEGER NOT NULL,
    "owner_id" INTEGER,
    "jobs_id" INTEGER NOT NULL,
    "pay_rate" DECIMAL(10,2),
    "deleted" BOOLEAN NOT NULL DEFAULT false,
    "delete_count" INTEGER,
    "time_in" TIMESTAMP(3),
    "time_out" TIMESTAMP(3),
    "break1_time_in" TIME,
    "break1_time_out" TIME,
    "break2_time_in" TIME,
    "break2_time_out" TIME,
    "schedule_id" INTEGER,
    "automatic_clock_out" BOOLEAN NOT NULL DEFAULT false,
    "added" BOOLEAN NOT NULL DEFAULT false,
    "edited" BOOLEAN NOT NULL DEFAULT false,
    "regular_time" DECIMAL(10,2),
    "break_time" DECIMAL(10,2),
    "daily_overtime" DECIMAL(10,2),
    "weekly_overtime" DECIMAL(10,2),
    "double_overtime" DECIMAL(10,2),
    "total_time" DECIMAL(10,2),
    "daily_ot_rate" DECIMAL(10,2),
    "weekly_ot_rate" DECIMAL(10,2),
    "double_ot_rate" DECIMAL(10,2),
    "cost" DECIMAL(10,2),
    "overhead" DECIMAL(10,2),
    "total_cost" DECIMAL(10,2),
    "regular_pay" DECIMAL(10,2),
    "daily_ot_pay" DECIMAL(10,2),
    "weekly_ot_pay" DECIMAL(10,2),
    "double_ot_pay" DECIMAL(10,2),
    "break1_new_time_in" TIMESTAMP(3),
    "break1_new_time_out" TIMESTAMP(3),
    "break2_new_time_in" TIMESTAMP(3),
    "break2_new_time_out" TIMESTAMP(3),
    "sixth_day_overtime" DECIMAL(10,2),
    "seventh_day_overtime" DECIMAL(10,2),
    "sixth_day_ot_rate" DECIMAL(10,2),
    "seventh_day_ot_rate" DECIMAL(10,2),
    "sixth_day_ot_pay" DECIMAL(10,2),
    "seventh_day_ot_pay" DECIMAL(10,2),
    "adjustment1" DECIMAL(10,2),
    "adjustment2" DECIMAL(10,2),
    "adjustment3" DECIMAL(10,2),
    "adjustment4" DECIMAL(10,2),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "time_cards_pkey" PRIMARY KEY ("time_card_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_user_email_key" ON "users"("user_email");

-- CreateIndex
CREATE UNIQUE INDEX "general_settings_company_id_key" ON "general_settings"("company_id");

-- CreateIndex
CREATE UNIQUE INDEX "restaurant_settings_restaurant_id_key" ON "restaurant_settings"("restaurant_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_restaurant_access_user_id_restaurant_id_key" ON "user_restaurant_access"("user_id", "restaurant_id");

-- CreateIndex
CREATE UNIQUE INDEX "labor_groups_restaurant_id_labor_group_number_key" ON "labor_groups"("restaurant_id", "labor_group_number");

-- CreateIndex
CREATE UNIQUE INDEX "skills_restaurant_id_skill_number_key" ON "skills"("restaurant_id", "skill_number");

-- CreateIndex
CREATE UNIQUE INDEX "termination_reasons_restaurant_id_termination_reason_number_key" ON "termination_reasons"("restaurant_id", "termination_reason_number");

-- CreateIndex
CREATE UNIQUE INDEX "jobs_restaurant_id_job_number_key" ON "jobs"("restaurant_id", "job_number");

-- CreateIndex
CREATE UNIQUE INDEX "employees_access_code_key" ON "employees"("access_code");

-- CreateIndex
CREATE UNIQUE INDEX "employees_restaurant_id_access_code_key" ON "employees"("restaurant_id", "access_code");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("company_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_settings" ADD CONSTRAINT "general_settings_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("company_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "restaurants" ADD CONSTRAINT "restaurants_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("company_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "restaurant_settings" ADD CONSTRAINT "restaurant_settings_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("restaurant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_restaurant_access" ADD CONSTRAINT "user_restaurant_access_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_restaurant_access" ADD CONSTRAINT "user_restaurant_access_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("restaurant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "labor_groups" ADD CONSTRAINT "labor_groups_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("restaurant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skills" ADD CONSTRAINT "skills_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("restaurant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "termination_reasons" ADD CONSTRAINT "termination_reasons_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("restaurant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("restaurant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_restaurant_id_labor_group_number_fkey" FOREIGN KEY ("restaurant_id", "labor_group_number") REFERENCES "labor_groups"("restaurant_id", "labor_group_number") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("restaurant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_termination_id_fkey" FOREIGN KEY ("termination_id") REFERENCES "termination_reasons"("termination_reasons_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_job1_fkey" FOREIGN KEY ("job1") REFERENCES "jobs"("jobs_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_job2_fkey" FOREIGN KEY ("job2") REFERENCES "jobs"("jobs_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_job3_fkey" FOREIGN KEY ("job3") REFERENCES "jobs"("jobs_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_job4_fkey" FOREIGN KEY ("job4") REFERENCES "jobs"("jobs_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_job5_fkey" FOREIGN KEY ("job5") REFERENCES "jobs"("jobs_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_job6_fkey" FOREIGN KEY ("job6") REFERENCES "jobs"("jobs_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "time_cards" ADD CONSTRAINT "time_cards_jobs_id_fkey" FOREIGN KEY ("jobs_id") REFERENCES "jobs"("jobs_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "time_cards" ADD CONSTRAINT "time_cards_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("restaurant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "time_cards" ADD CONSTRAINT "time_cards_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "employees"("employee_id") ON DELETE SET NULL ON UPDATE CASCADE;
