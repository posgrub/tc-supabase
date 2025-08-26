-- Migration: Add shortcuts fields to jobs table
-- This migration adds 8 shortcut fields for common shift times to the jobs table

-- Add shortcuts fields to jobs table
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shortcut1_clock_in TEXT DEFAULT '';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shortcut1_clock_out TEXT DEFAULT '';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shortcut2_clock_in TEXT DEFAULT '';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shortcut2_clock_out TEXT DEFAULT '';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shortcut3_clock_in TEXT DEFAULT '';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shortcut3_clock_out TEXT DEFAULT '';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shortcut4_clock_in TEXT DEFAULT '';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shortcut4_clock_out TEXT DEFAULT '';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shortcut5_clock_in TEXT DEFAULT '';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shortcut5_clock_out TEXT DEFAULT '';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shortcut6_clock_in TEXT DEFAULT '';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shortcut6_clock_out TEXT DEFAULT '';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shortcut7_clock_in TEXT DEFAULT '';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shortcut7_clock_out TEXT DEFAULT '';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shortcut8_clock_in TEXT DEFAULT '';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shortcut8_clock_out TEXT DEFAULT '';

-- Update existing jobs with some default shortcuts (optional)
-- This provides sample data for existing jobs
UPDATE jobs SET 
  shortcut1_clock_in = '10:30 AM',
  shortcut1_clock_out = '04:30 PM',
  shortcut2_clock_in = '11:00 AM',
  shortcut2_clock_out = '05:00 PM',
  shortcut3_clock_in = '04:30 PM',
  shortcut3_clock_out = '10:00 PM',
  shortcut4_clock_in = '05:00 PM',
  shortcut4_clock_out = '11:59 PM'
WHERE shortcut1_clock_in = '' OR shortcut1_clock_in IS NULL;

-- Add comment to document the purpose of these fields
COMMENT ON COLUMN jobs.shortcut1_clock_in IS 'First shortcut: Clock in time for common shift (format: HH:MM AM/PM)';
COMMENT ON COLUMN jobs.shortcut1_clock_out IS 'First shortcut: Clock out time for common shift (format: HH:MM AM/PM)';
COMMENT ON COLUMN jobs.shortcut2_clock_in IS 'Second shortcut: Clock in time for common shift (format: HH:MM AM/PM)';
COMMENT ON COLUMN jobs.shortcut2_clock_out IS 'Second shortcut: Clock out time for common shift (format: HH:MM AM/PM)';
COMMENT ON COLUMN jobs.shortcut3_clock_in IS 'Third shortcut: Clock in time for common shift (format: HH:MM AM/PM)';
COMMENT ON COLUMN jobs.shortcut3_clock_out IS 'Third shortcut: Clock out time for common shift (format: HH:MM AM/PM)';
COMMENT ON COLUMN jobs.shortcut4_clock_in IS 'Fourth shortcut: Clock in time for common shift (format: HH:MM AM/PM)';
COMMENT ON COLUMN jobs.shortcut4_clock_out IS 'Fourth shortcut: Clock out time for common shift (format: HH:MM AM/PM)';
COMMENT ON COLUMN jobs.shortcut5_clock_in IS 'Fifth shortcut: Clock in time for common shift (format: HH:MM AM/PM)';
COMMENT ON COLUMN jobs.shortcut5_clock_out IS 'Fifth shortcut: Clock out time for common shift (format: HH:MM AM/PM)';
COMMENT ON COLUMN jobs.shortcut6_clock_in IS 'Sixth shortcut: Clock in time for common shift (format: HH:MM AM/PM)';
COMMENT ON COLUMN jobs.shortcut6_clock_out IS 'Sixth shortcut: Clock out time for common shift (format: HH:MM AM/PM)';
COMMENT ON COLUMN jobs.shortcut7_clock_in IS 'Seventh shortcut: Clock in time for common shift (format: HH:MM AM/PM)';
COMMENT ON COLUMN jobs.shortcut7_clock_out IS 'Seventh shortcut: Clock out time for common shift (format: HH:MM AM/PM)';
COMMENT ON COLUMN jobs.shortcut8_clock_in IS 'Eighth shortcut: Clock in time for common shift (format: HH:MM AM/PM)';
COMMENT ON COLUMN jobs.shortcut8_clock_out IS 'Eighth shortcut: Clock out time for common shift (format: HH:MM AM/PM)';

-- Add check constraints to ensure proper time format (HH:MM AM/PM)
-- This regex validates: HH:MM AM/PM format where HH is 1-12, MM is 00-59, and AM/PM is required
ALTER TABLE jobs ADD CONSTRAINT chk_shortcut1_clock_in_format 
  CHECK (shortcut1_clock_in = '' OR shortcut1_clock_in ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut1_clock_out_format 
  CHECK (shortcut1_clock_out = '' OR shortcut1_clock_out ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut2_clock_in_format 
  CHECK (shortcut2_clock_in = '' OR shortcut2_clock_in ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut2_clock_out_format 
  CHECK (shortcut2_clock_out = '' OR shortcut2_clock_out ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut3_clock_in_format 
  CHECK (shortcut3_clock_in = '' OR shortcut3_clock_in ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut3_clock_out_format 
  CHECK (shortcut3_clock_out = '' OR shortcut3_clock_out ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut4_clock_in_format 
  CHECK (shortcut4_clock_in = '' OR shortcut4_clock_in ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut4_clock_out_format 
  CHECK (shortcut4_clock_out = '' OR shortcut4_clock_out ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut5_clock_in_format 
  CHECK (shortcut5_clock_in = '' OR shortcut5_clock_in ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut5_clock_out_format 
  CHECK (shortcut5_clock_out = '' OR shortcut5_clock_out ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut6_clock_in_format 
  CHECK (shortcut6_clock_in = '' OR shortcut6_clock_in ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut6_clock_out_format 
  CHECK (shortcut6_clock_out = '' OR shortcut6_clock_out ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut7_clock_in_format 
  CHECK (shortcut7_clock_in = '' OR shortcut7_clock_in ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut7_clock_out_format 
  CHECK (shortcut7_clock_out = '' OR shortcut7_clock_out ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut8_clock_in_format 
  CHECK (shortcut8_clock_in = '' OR shortcut8_clock_in ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');

ALTER TABLE jobs ADD CONSTRAINT chk_shortcut8_clock_out_format 
  CHECK (shortcut8_clock_out = '' OR shortcut8_clock_out ~ '^(1[0-2]|0?[1-9]):([0-5][0-9]) (AM|PM)$');
