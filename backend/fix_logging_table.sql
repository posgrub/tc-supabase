-- Add missing columns to time_card_logs table
ALTER TABLE time_card_logs 
ADD COLUMN IF NOT EXISTS created_by_employee INT,
ADD COLUMN IF NOT EXISTS created_by_user BIGINT,
ADD COLUMN IF NOT EXISTS ip_address VARCHAR(45),
ADD COLUMN IF NOT EXISTS user_agent TEXT;

-- Add foreign key constraints
ALTER TABLE time_card_logs 
ADD CONSTRAINT fk_time_card_logs_created_by_employee 
FOREIGN KEY (created_by_employee) REFERENCES employees(employee_id);

ALTER TABLE time_card_logs 
ADD CONSTRAINT fk_time_card_logs_created_by_user 
FOREIGN KEY (created_by_user) REFERENCES users(id);

-- Show the updated table structure
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'time_card_logs' 
ORDER BY ordinal_position; 