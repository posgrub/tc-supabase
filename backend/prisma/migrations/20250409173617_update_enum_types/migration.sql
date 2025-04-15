/*
  Warnings:

  - The `payroll_type` column on the `restaurant_settings` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `bi_monthly_day_of_week` column on the `restaurant_settings` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `time_zone` column on the `restaurant_settings` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "payroll_type" AS ENUM ('Continuous', 'BiMonthly');

-- CreateEnum
CREATE TYPE "week_day" AS ENUM ('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun');

-- CreateEnum
CREATE TYPE "timezone_type" AS ENUM ('UTC', 'US_Eastern', 'US_Central', 'US_Mountain', 'US_Pacific', 'America_New_York', 'America_Chicago', 'America_Denver', 'America_Los_Angeles');

-- AlterTable
ALTER TABLE "restaurant_settings" DROP COLUMN "payroll_type",
ADD COLUMN     "payroll_type" "payroll_type" NOT NULL DEFAULT 'Continuous',
DROP COLUMN "bi_monthly_day_of_week",
ADD COLUMN     "bi_monthly_day_of_week" "week_day" NOT NULL DEFAULT 'Mon',
DROP COLUMN "time_zone",
ADD COLUMN     "time_zone" "timezone_type" NOT NULL DEFAULT 'UTC';
