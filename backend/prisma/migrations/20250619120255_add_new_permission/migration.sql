-- AlterTable
ALTER TABLE "user_restaurant_access" ADD COLUMN     "can_edit_audit_logs" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_edit_general_settings" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_edit_jobs" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_edit_payroll_reports" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_edit_punch" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_edit_restaurant_settings" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_edit_restaurants" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_edit_user_restaurant_settings" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_view_audit_logs" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_view_employees" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_view_general_settings" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_view_jobs" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_view_labor" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_view_payroll_reports" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_view_punch" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_view_restaurant_settings" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_view_restaurants" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_view_skills" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_view_termination_reasons" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_view_time_cards" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_view_user_restaurant_settings" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "can_view_users" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "time_card_logs" (
    "log_id" BIGSERIAL NOT NULL,
    "time_card_id" BIGINT,
    "restaurant_id" INTEGER NOT NULL,
    "owner_id" INTEGER,
    "action_type" TEXT NOT NULL,
    "action_details" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_employee" INTEGER,
    "created_by_user" BIGINT,
    "ip_address" TEXT,
    "user_agent" TEXT,

    CONSTRAINT "time_card_logs_pkey" PRIMARY KEY ("log_id")
);

-- AddForeignKey
ALTER TABLE "time_card_logs" ADD CONSTRAINT "time_card_logs_restaurant_id_fkey" FOREIGN KEY ("restaurant_id") REFERENCES "restaurants"("restaurant_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "time_card_logs" ADD CONSTRAINT "time_card_logs_time_card_id_fkey" FOREIGN KEY ("time_card_id") REFERENCES "time_cards"("time_card_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "time_card_logs" ADD CONSTRAINT "time_card_logs_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "employees"("employee_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "time_card_logs" ADD CONSTRAINT "time_card_logs_created_by_employee_fkey" FOREIGN KEY ("created_by_employee") REFERENCES "employees"("employee_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "time_card_logs" ADD CONSTRAINT "time_card_logs_created_by_user_fkey" FOREIGN KEY ("created_by_user") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
