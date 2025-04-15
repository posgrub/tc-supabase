-- CreateTable
CREATE TABLE "users" (
    "id" BIGSERIAL NOT NULL,
    "user_id" TEXT NOT NULL,
    "user_email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "address" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',
    "is_super_admin" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "restaurants" (
    "restaurant_id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "restaurant_name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "restaurants_pkey" PRIMARY KEY ("restaurant_id")
);

-- CreateTable
CREATE TABLE "user_restaurant_access" (
    "access_id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "restaurant_id" BIGINT NOT NULL,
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
CREATE TABLE "employees" (
    "employee_id" BIGSERIAL NOT NULL,
    "restaurant_id" BIGINT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "nickname" TEXT NOT NULL,
    "access_code" TEXT,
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
    "status" TEXT NOT NULL DEFAULT 'Active',
    "language_status" TEXT NOT NULL DEFAULT 'English',
    "w4_status" TEXT NOT NULL DEFAULT 'Single',
    "w4_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "w4_allowances" INTEGER NOT NULL DEFAULT 0,
    "salary_day" DOUBLE PRECISION NOT NULL DEFAULT 0,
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
    "pay_rate1" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "pay_rate2" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "pay_rate3" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "level1" TEXT NOT NULL DEFAULT '0',
    "level2" TEXT NOT NULL DEFAULT '0',
    "level3" TEXT NOT NULL DEFAULT '0',
    "level4" TEXT NOT NULL DEFAULT '0',
    "level5" TEXT NOT NULL DEFAULT '0',
    "level6" TEXT NOT NULL DEFAULT '0',
    "level7" TEXT NOT NULL DEFAULT '0',
    "level8" TEXT NOT NULL DEFAULT '0',
    "level9" TEXT NOT NULL DEFAULT '0',
    "level10" TEXT NOT NULL DEFAULT '0',
    "level11" TEXT NOT NULL DEFAULT '0',
    "level12" TEXT NOT NULL DEFAULT '0',
    "level13" TEXT NOT NULL DEFAULT '0',
    "level14" TEXT NOT NULL DEFAULT '0',
    "level15" TEXT NOT NULL DEFAULT '0',
    "level16" TEXT NOT NULL DEFAULT '0',
    "level17" TEXT NOT NULL DEFAULT '0',
    "level18" TEXT NOT NULL DEFAULT '0',
    "level19" TEXT NOT NULL DEFAULT '0',
    "level20" TEXT NOT NULL DEFAULT '0',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "employees_pkey" PRIMARY KEY ("employee_id")
);

-- CreateTable
CREATE TABLE "jobs" (
    "job_id" INTEGER NOT NULL,
    "restaurant_id" BIGINT NOT NULL,
    "labor_group_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "external_id" TEXT NOT NULL DEFAULT '',
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "overtime_daily" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "overtime_double" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "overtime_weekly" DOUBLE PRECISION NOT NULL DEFAULT 0,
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

    CONSTRAINT "jobs_pkey" PRIMARY KEY ("job_id")
);

-- CreateTable
CREATE TABLE "labor_groups" (
    "labor_group_id" BIGSERIAL NOT NULL,
    "restaurant_id" BIGINT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "labor_groups_pkey" PRIMARY KEY ("labor_group_id")
);

-- CreateTable
CREATE TABLE "skills" (
    "skill_id" BIGSERIAL NOT NULL,
    "restaurant_id" BIGINT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "skills_pkey" PRIMARY KEY ("skill_id")
);

-- CreateTable
CREATE TABLE "termination_reasons" (
    "termination_id" BIGSERIAL NOT NULL,
    "restaurant_id" BIGINT NOT NULL,
    "name" TEXT NOT NULL,
    "reason" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "termination_reasons_pkey" PRIMARY KEY ("termination_id")
);

-- CreateTable
CREATE TABLE "restaurant_settings" (
    "restaurant_settings_id" BIGSERIAL NOT NULL,
    "restaurant_id" BIGINT NOT NULL,
    "address" TEXT NOT NULL DEFAULT '',
    "state" TEXT NOT NULL DEFAULT '',
    "city" TEXT NOT NULL DEFAULT '',
    "zip_code" TEXT NOT NULL DEFAULT '',
    "employee_id_mask1" TEXT NOT NULL DEFAULT '',
    "employee_id_mask2" TEXT NOT NULL DEFAULT '',
    "id1_mandatory" BOOLEAN NOT NULL DEFAULT false,
    "id2_mandatory" BOOLEAN NOT NULL DEFAULT false,
    "minimum_wage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "automatic_clock_out" TIMESTAMP(3),
    "payroll_type" TEXT NOT NULL DEFAULT 'Continuous',
    "continuous_start_date" TIMESTAMP(3),
    "continuous_length" INTEGER NOT NULL DEFAULT 7,
    "bi_monthly_start_date" INTEGER NOT NULL DEFAULT 1,
    "bi_monthly_end_date" INTEGER NOT NULL DEFAULT 1,
    "bi_monthly_day_of_week" TEXT NOT NULL DEFAULT 'Mon',
    "overtime_daily_hours" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "overtime_double_hours" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "overtime_weekly_hours" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "overtime_6th_day_rate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "overtime_7th_day_rate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "overtime_weighted_average" BOOLEAN NOT NULL DEFAULT false,
    "certification_name1" TEXT DEFAULT 'Certification Name 1',
    "certification_enforce1" BOOLEAN NOT NULL DEFAULT false,
    "certification_name2" TEXT DEFAULT 'Certification Name 2',
    "certification_enforce2" BOOLEAN NOT NULL DEFAULT false,
    "time_zone" TEXT NOT NULL DEFAULT 'UTC',

    CONSTRAINT "restaurant_settings_pkey" PRIMARY KEY ("restaurant_settings_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_user_id_key" ON "users"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_user_email_key" ON "users"("user_email");

-- CreateIndex
CREATE UNIQUE INDEX "user_restaurant_access_user_id_restaurant_id_key" ON "user_restaurant_access"("user_id", "restaurant_id");

-- CreateIndex
CREATE UNIQUE INDEX "employees_access_code_key" ON "employees"("access_code");

-- CreateIndex
CREATE UNIQUE INDEX "restaurant_settings_restaurant_id_key" ON "restaurant_settings"("restaurant_id");

-- AddForeignKey
ALTER TABLE "restaurants" ADD CONSTRAINT "restaurants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_restaurant_access" ADD CONSTRAINT "user_restaurant_access_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_restaurant_access" ADD CONSTRAINT "user_restaurant_access_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("restaurant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("restaurant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("restaurant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "labor_groups" ADD CONSTRAINT "labor_groups_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("restaurant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skills" ADD CONSTRAINT "skills_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("restaurant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "termination_reasons" ADD CONSTRAINT "termination_reasons_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("restaurant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "restaurant_settings" ADD CONSTRAINT "restaurant_settings_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("restaurant_id") ON DELETE RESTRICT ON UPDATE CASCADE;
