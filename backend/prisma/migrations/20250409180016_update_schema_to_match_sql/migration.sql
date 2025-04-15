/*
  Warnings:

  - The primary key for the `employees` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `employee_id` on the `employees` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `Integer`.
  - You are about to alter the column `restaurant_id` on the `employees` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `Integer`.
  - The `status` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `language_status` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `w4_status` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level1` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level2` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level3` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level4` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level5` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level6` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level7` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level8` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level9` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level10` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level11` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level12` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level13` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level14` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level15` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level16` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level17` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level18` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level19` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `level20` column on the `employees` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `jobs` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `job_id` on the `jobs` table. All the data in the column will be lost.
  - You are about to alter the column `restaurant_id` on the `jobs` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `Integer`.
  - The primary key for the `labor_groups` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `labor_group_id` on the `labor_groups` table. All the data in the column will be lost.
  - You are about to alter the column `restaurant_id` on the `labor_groups` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `Integer`.
  - The primary key for the `restaurant_settings` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `restaurant_settings_id` on the `restaurant_settings` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `Integer`.
  - You are about to alter the column `restaurant_id` on the `restaurant_settings` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `Integer`.
  - The primary key for the `restaurants` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `user_id` on the `restaurants` table. All the data in the column will be lost.
  - You are about to alter the column `restaurant_id` on the `restaurants` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `Integer`.
  - The primary key for the `skills` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `skill_id` on the `skills` table. All the data in the column will be lost.
  - You are about to alter the column `restaurant_id` on the `skills` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `Integer`.
  - The primary key for the `termination_reasons` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `termination_id` on the `termination_reasons` table. All the data in the column will be lost.
  - You are about to alter the column `restaurant_id` on the `termination_reasons` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `Integer`.
  - The primary key for the `user_restaurant_access` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to alter the column `access_id` on the `user_restaurant_access` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `Integer`.
  - You are about to alter the column `restaurant_id` on the `user_restaurant_access` table. The data in that column could be lost. The data in that column will be cast from `BigInt` to `Integer`.
  - You are about to drop the column `user_id` on the `users` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[restaurant_id,access_code]` on the table `employees` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[restaurant_id,job_number]` on the table `jobs` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[restaurant_id,labor_group_number]` on the table `labor_groups` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[restaurant_id,skill_number]` on the table `skills` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[restaurant_id,termination_reason_number]` on the table `termination_reasons` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `company_id` to the `restaurants` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "employment_status" AS ENUM ('Active', 'Inactive', 'Terminated');

-- CreateEnum
CREATE TYPE "w4_status" AS ENUM ('Single', 'Married', 'Married_Single_Rate');

-- CreateEnum
CREATE TYPE "language_status" AS ENUM ('English', 'Spanish');

-- CreateEnum
CREATE TYPE "skill_level" AS ENUM ('Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten');

-- DropForeignKey
ALTER TABLE "employees" DROP CONSTRAINT "employees_restaurant_id_fkey";

-- DropForeignKey
ALTER TABLE "jobs" DROP CONSTRAINT "jobs_restaurant_id_fkey";

-- DropForeignKey
ALTER TABLE "labor_groups" DROP CONSTRAINT "labor_groups_restaurant_id_fkey";

-- DropForeignKey
ALTER TABLE "restaurant_settings" DROP CONSTRAINT "restaurant_settings_restaurant_id_fkey";

-- DropForeignKey
ALTER TABLE "restaurants" DROP CONSTRAINT "restaurants_user_id_fkey";

-- DropForeignKey
ALTER TABLE "skills" DROP CONSTRAINT "skills_restaurant_id_fkey";

-- DropForeignKey
ALTER TABLE "termination_reasons" DROP CONSTRAINT "termination_reasons_restaurant_id_fkey";

-- DropForeignKey
ALTER TABLE "user_restaurant_access" DROP CONSTRAINT "user_restaurant_access_restaurant_id_fkey";

-- DropIndex
DROP INDEX "users_user_id_key";

-- AlterTable
ALTER TABLE "employees" DROP CONSTRAINT "employees_pkey",
ADD COLUMN     "pay_rate4" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "pay_rate5" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "pay_rate6" DOUBLE PRECISION NOT NULL DEFAULT 0,
ALTER COLUMN "employee_id" SET DATA TYPE SERIAL,
ALTER COLUMN "restaurant_id" SET DATA TYPE INTEGER,
DROP COLUMN "status",
ADD COLUMN     "status" "employment_status" NOT NULL DEFAULT 'Active',
DROP COLUMN "language_status",
ADD COLUMN     "language_status" "language_status" NOT NULL DEFAULT 'English',
DROP COLUMN "w4_status",
ADD COLUMN     "w4_status" "w4_status" NOT NULL DEFAULT 'Single',
DROP COLUMN "level1",
ADD COLUMN     "level1" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level2",
ADD COLUMN     "level2" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level3",
ADD COLUMN     "level3" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level4",
ADD COLUMN     "level4" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level5",
ADD COLUMN     "level5" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level6",
ADD COLUMN     "level6" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level7",
ADD COLUMN     "level7" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level8",
ADD COLUMN     "level8" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level9",
ADD COLUMN     "level9" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level10",
ADD COLUMN     "level10" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level11",
ADD COLUMN     "level11" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level12",
ADD COLUMN     "level12" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level13",
ADD COLUMN     "level13" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level14",
ADD COLUMN     "level14" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level15",
ADD COLUMN     "level15" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level16",
ADD COLUMN     "level16" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level17",
ADD COLUMN     "level17" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level18",
ADD COLUMN     "level18" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level19",
ADD COLUMN     "level19" "skill_level" NOT NULL DEFAULT 'Zero',
DROP COLUMN "level20",
ADD COLUMN     "level20" "skill_level" NOT NULL DEFAULT 'Zero',
ADD CONSTRAINT "employees_pkey" PRIMARY KEY ("employee_id");

-- AlterTable
ALTER TABLE "jobs" DROP CONSTRAINT "jobs_pkey",
DROP COLUMN "job_id",
ADD COLUMN     "job_number" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "jobs_id" SERIAL NOT NULL,
ALTER COLUMN "restaurant_id" SET DATA TYPE INTEGER,
ADD CONSTRAINT "jobs_pkey" PRIMARY KEY ("jobs_id");

-- AlterTable
ALTER TABLE "labor_groups" DROP CONSTRAINT "labor_groups_pkey",
DROP COLUMN "labor_group_id",
ADD COLUMN     "id" SERIAL NOT NULL,
ADD COLUMN     "labor_group_number" INTEGER NOT NULL DEFAULT 1,
ALTER COLUMN "restaurant_id" SET DATA TYPE INTEGER,
ADD CONSTRAINT "labor_groups_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "restaurant_settings" DROP CONSTRAINT "restaurant_settings_pkey",
ALTER COLUMN "restaurant_settings_id" SET DATA TYPE SERIAL,
ALTER COLUMN "restaurant_id" SET DATA TYPE INTEGER,
ADD CONSTRAINT "restaurant_settings_pkey" PRIMARY KEY ("restaurant_settings_id");

-- AlterTable
ALTER TABLE "restaurants" DROP CONSTRAINT "restaurants_pkey",
DROP COLUMN "user_id",
ADD COLUMN     "company_id" INTEGER NOT NULL,
ALTER COLUMN "restaurant_id" SET DATA TYPE SERIAL,
ADD CONSTRAINT "restaurants_pkey" PRIMARY KEY ("restaurant_id");

-- AlterTable
ALTER TABLE "skills" DROP CONSTRAINT "skills_pkey",
DROP COLUMN "skill_id",
ADD COLUMN     "id" SERIAL NOT NULL,
ADD COLUMN     "skill_number" INTEGER NOT NULL DEFAULT 1,
ALTER COLUMN "restaurant_id" SET DATA TYPE INTEGER,
ADD CONSTRAINT "skills_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "termination_reasons" DROP CONSTRAINT "termination_reasons_pkey",
DROP COLUMN "termination_id",
ADD COLUMN     "termination_reason_number" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "termination_reasons_id" SERIAL NOT NULL,
ALTER COLUMN "restaurant_id" SET DATA TYPE INTEGER,
ADD CONSTRAINT "termination_reasons_pkey" PRIMARY KEY ("termination_reasons_id");

-- AlterTable
ALTER TABLE "user_restaurant_access" DROP CONSTRAINT "user_restaurant_access_pkey",
ALTER COLUMN "access_id" SET DATA TYPE SERIAL,
ALTER COLUMN "restaurant_id" SET DATA TYPE INTEGER,
ADD CONSTRAINT "user_restaurant_access_pkey" PRIMARY KEY ("access_id");

-- AlterTable
ALTER TABLE "users" DROP COLUMN "user_id",
ADD COLUMN     "company_id" INTEGER,
ADD COLUMN     "is_company_admin" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "state" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "zip_code" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "companies" (
    "company_id" SERIAL NOT NULL,
    "company_name" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("company_id")
);

-- CreateTable
CREATE TABLE "general_settings" (
    "setting_id" SERIAL NOT NULL,
    "company_id" INTEGER NOT NULL,
    "enable_audit_logs" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "general_settings_pkey" PRIMARY KEY ("setting_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "general_settings_company_id_key" ON "general_settings"("company_id");

-- CreateIndex
CREATE UNIQUE INDEX "employees_restaurant_id_access_code_key" ON "employees"("restaurant_id", "access_code");

-- CreateIndex
CREATE UNIQUE INDEX "jobs_restaurant_id_job_number_key" ON "jobs"("restaurant_id", "job_number");

-- CreateIndex
CREATE UNIQUE INDEX "labor_groups_restaurant_id_labor_group_number_key" ON "labor_groups"("restaurant_id", "labor_group_number");

-- CreateIndex
CREATE UNIQUE INDEX "skills_restaurant_id_skill_number_key" ON "skills"("restaurant_id", "skill_number");

-- CreateIndex
CREATE UNIQUE INDEX "termination_reasons_restaurant_id_termination_reason_number_key" ON "termination_reasons"("restaurant_id", "termination_reason_number");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("company_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "general_settings" ADD CONSTRAINT "general_settings_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("company_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "restaurants" ADD CONSTRAINT "restaurants_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("company_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "restaurant_settings" ADD CONSTRAINT "restaurant_settings_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("restaurant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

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
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_labor_group_id_fkey" FOREIGN KEY ("labor_group_id") REFERENCES "labor_groups"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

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
