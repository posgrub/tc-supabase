/*
  Warnings:

  - The values [0,1,2,3,4,5,6,7,8,9,10] on the enum `skill_level` will be removed. If these variants are still used in the database, this will fail.
  - The values [US/Eastern,US/Central,US/Mountain,US/Pacific,America/New_York,America/Chicago,America/Denver,America/Los_Angeles] on the enum `timezone_type` will be removed. If these variants are still used in the database, this will fail.
  - The values [Married/Single Rate] on the enum `w4_status` will be removed. If these variants are still used in the database, this will fail.
  - A unique constraint covering the columns `[user_id]` on the table `users` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[company_id,is_super_admin]` on the table `users` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `company_id` to the `restaurants` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "skill_level_new" AS ENUM ('Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten');
ALTER TABLE "employees" ALTER COLUMN "level1" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level10" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level11" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level12" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level13" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level14" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level15" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level16" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level17" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level18" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level19" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level2" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level20" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level3" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level4" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level5" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level6" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level7" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level8" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level9" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "level1" TYPE "skill_level_new" USING ("level1"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level2" TYPE "skill_level_new" USING ("level2"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level3" TYPE "skill_level_new" USING ("level3"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level4" TYPE "skill_level_new" USING ("level4"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level5" TYPE "skill_level_new" USING ("level5"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level6" TYPE "skill_level_new" USING ("level6"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level7" TYPE "skill_level_new" USING ("level7"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level8" TYPE "skill_level_new" USING ("level8"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level9" TYPE "skill_level_new" USING ("level9"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level10" TYPE "skill_level_new" USING ("level10"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level11" TYPE "skill_level_new" USING ("level11"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level12" TYPE "skill_level_new" USING ("level12"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level13" TYPE "skill_level_new" USING ("level13"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level14" TYPE "skill_level_new" USING ("level14"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level15" TYPE "skill_level_new" USING ("level15"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level16" TYPE "skill_level_new" USING ("level16"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level17" TYPE "skill_level_new" USING ("level17"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level18" TYPE "skill_level_new" USING ("level18"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level19" TYPE "skill_level_new" USING ("level19"::text::"skill_level_new");
ALTER TABLE "employees" ALTER COLUMN "level20" TYPE "skill_level_new" USING ("level20"::text::"skill_level_new");
ALTER TYPE "skill_level" RENAME TO "skill_level_old";
ALTER TYPE "skill_level_new" RENAME TO "skill_level";
DROP TYPE "skill_level_old";
ALTER TABLE "employees" ALTER COLUMN "level1" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level10" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level11" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level12" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level13" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level14" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level15" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level16" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level17" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level18" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level19" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level2" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level20" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level3" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level4" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level5" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level6" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level7" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level8" SET DEFAULT 'Zero';
ALTER TABLE "employees" ALTER COLUMN "level9" SET DEFAULT 'Zero';
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "timezone_type_new" AS ENUM ('UTC', 'US_Eastern', 'US_Central', 'US_Mountain', 'US_Pacific', 'America_New_York', 'America_Chicago', 'America_Denver', 'America_Los_Angeles');
ALTER TABLE "restaurant_settings" ALTER COLUMN "time_zone" DROP DEFAULT;
ALTER TABLE "restaurant_settings" ALTER COLUMN "time_zone" TYPE "timezone_type_new" USING ("time_zone"::text::"timezone_type_new");
ALTER TYPE "timezone_type" RENAME TO "timezone_type_old";
ALTER TYPE "timezone_type_new" RENAME TO "timezone_type";
DROP TYPE "timezone_type_old";
ALTER TABLE "restaurant_settings" ALTER COLUMN "time_zone" SET DEFAULT 'UTC';
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "w4_status_new" AS ENUM ('Single', 'Married', 'Married_Single_Rate');
ALTER TABLE "employees" ALTER COLUMN "w4_status" DROP DEFAULT;
ALTER TABLE "employees" ALTER COLUMN "w4_status" TYPE "w4_status_new" USING ("w4_status"::text::"w4_status_new");
ALTER TYPE "w4_status" RENAME TO "w4_status_old";
ALTER TYPE "w4_status_new" RENAME TO "w4_status";
DROP TYPE "w4_status_old";
ALTER TABLE "employees" ALTER COLUMN "w4_status" SET DEFAULT 'Single';
COMMIT;

-- DropIndex
DROP INDEX "idx_employees_access_code";

-- AlterTable
ALTER TABLE "employees" ADD COLUMN     "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "level1" SET DEFAULT 'Zero',
ALTER COLUMN "level2" SET DEFAULT 'Zero',
ALTER COLUMN "level3" SET DEFAULT 'Zero',
ALTER COLUMN "level4" SET DEFAULT 'Zero',
ALTER COLUMN "level5" SET DEFAULT 'Zero',
ALTER COLUMN "level6" SET DEFAULT 'Zero',
ALTER COLUMN "level7" SET DEFAULT 'Zero',
ALTER COLUMN "level8" SET DEFAULT 'Zero',
ALTER COLUMN "level9" SET DEFAULT 'Zero',
ALTER COLUMN "level10" SET DEFAULT 'Zero',
ALTER COLUMN "level11" SET DEFAULT 'Zero',
ALTER COLUMN "level12" SET DEFAULT 'Zero',
ALTER COLUMN "level13" SET DEFAULT 'Zero',
ALTER COLUMN "level14" SET DEFAULT 'Zero',
ALTER COLUMN "level15" SET DEFAULT 'Zero',
ALTER COLUMN "level16" SET DEFAULT 'Zero',
ALTER COLUMN "level17" SET DEFAULT 'Zero',
ALTER COLUMN "level18" SET DEFAULT 'Zero',
ALTER COLUMN "level19" SET DEFAULT 'Zero',
ALTER COLUMN "level20" SET DEFAULT 'Zero';

-- AlterTable
ALTER TABLE "restaurants" ADD COLUMN     "company_id" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "time_cards" ADD COLUMN     "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "company_id" INTEGER,
ADD COLUMN     "is_company_admin" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "state" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "zip_code" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "companies" (
    "company_id" SERIAL NOT NULL,
    "company_name" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("company_id")
);

-- CreateIndex
CREATE INDEX "idx_restaurants_company_id" ON "restaurants"("company_id");

-- CreateIndex
CREATE UNIQUE INDEX "idx_users_user_id" ON "users"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "unique_company_super_admin" ON "users"("company_id", "is_super_admin");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("company_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "restaurants" ADD CONSTRAINT "restaurants_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("company_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "unique_restaurant_settings_restaurant_id" RENAME TO "idx_restaurant_settings_restaurant_id";

-- RenameIndex
ALTER INDEX "users_user_email_key" RENAME TO "idx_users_user_email";
