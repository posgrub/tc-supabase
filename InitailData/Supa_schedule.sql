-- ============================================================
-- SCHEDULING MODULE (MERGED FOR YOUR EXISTING TC-SUPABASE SCHEMA)
-- Safe: additive only. Uses IF NOT EXISTS, no drops of your tables.
-- ============================================================

-- 0) Helper: generic touch trigger
CREATE OR REPLACE FUNCTION trg_touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END $$;

-- ------------------------------------------------------------
-- 1) ENUMS (new)
-- ------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'schedule_status') THEN
    CREATE TYPE schedule_status AS ENUM ('draft','published','archived');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'schedule_row_status') THEN
    CREATE TYPE schedule_row_status AS ENUM ('active','hidden');
  END IF;
END$$;

-- ------------------------------------------------------------
-- 2) Enforcement defaults (restaurant-level) + per-employee flag
-- (You already store grace per Job; this adds restaurant-wide defaults)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS schedule_enforcement_settings (
  id                      BIGSERIAL PRIMARY KEY,
  restaurant_id           INT NOT NULL REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
  start_day_of_week       week_day NOT NULL DEFAULT 'Mon',
  grace_in_minutes        SMALLINT NOT NULL DEFAULT 5,
  grace_out_minutes       SMALLINT NOT NULL DEFAULT 5,
  bump_early_clock_ins    BOOLEAN NOT NULL DEFAULT FALSE,
  bump_late_clock_outs    BOOLEAN NOT NULL DEFAULT FALSE,
  bump_early_minutes      SMALLINT NOT NULL DEFAULT 15,
  bump_late_minutes       SMALLINT NOT NULL DEFAULT 15,
  enforce_scheduling_default BOOLEAN NOT NULL DEFAULT FALSE,
  weekly_overtime_limit_hours NUMERIC(5,2) DEFAULT 40.0,
  daily_overtime_limit_hours NUMERIC(5,2) DEFAULT 8.0,
  created_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at              TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (restaurant_id)
);
DROP TRIGGER IF EXISTS schedule_enforcement_settings_touch_upd ON schedule_enforcement_settings;
CREATE TRIGGER schedule_enforcement_settings_touch_upd
BEFORE UPDATE ON schedule_enforcement_settings
FOR EACH ROW EXECUTE FUNCTION trg_touch_updated_at();

-- Per-employee “enforce scheduling” flag (non-destructive, avoids altering employees)
CREATE TABLE IF NOT EXISTS employee_scheduling_prefs (
  employee_id       INT PRIMARY KEY REFERENCES employees(employee_id) ON DELETE CASCADE,
  enforce_scheduling BOOLEAN NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
DROP TRIGGER IF EXISTS employee_scheduling_prefs_touch_upd ON employee_scheduling_prefs;
CREATE TRIGGER employee_scheduling_prefs_touch_upd
BEFORE UPDATE ON employee_scheduling_prefs
FOR EACH ROW EXECUTE FUNCTION trg_touch_updated_at();

-- Employee availability system for conflict detection
CREATE TABLE IF NOT EXISTS employee_availability (
  id              BIGSERIAL PRIMARY KEY,
  employee_id     INT NOT NULL REFERENCES employees(employee_id) ON DELETE CASCADE,
  day_of_week     week_day NOT NULL,
  start_time      TIME NOT NULL,
  end_time        TIME NOT NULL,
  is_available    BOOLEAN NOT NULL DEFAULT TRUE,
  notes           TEXT,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (employee_id, day_of_week)
);
CREATE INDEX IF NOT EXISTS idx_employee_availability_emp_day 
  ON employee_availability(employee_id, day_of_week);
DROP TRIGGER IF EXISTS employee_availability_touch_upd ON employee_availability;
CREATE TRIGGER employee_availability_touch_upd
BEFORE UPDATE ON employee_availability
FOR EACH ROW EXECUTE FUNCTION trg_touch_updated_at();

-- ------------------------------------------------------------
-- 3) Reusable schedule templates
-- (You already store 8 job shortcuts in jobs; this is higher-level reusable week patterns)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS schedule_templates (
  id              BIGSERIAL PRIMARY KEY,
  restaurant_id   INT NOT NULL REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
  template_name   TEXT NOT NULL,
  description     TEXT,
  created_by      INT REFERENCES employees(employee_id),
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (restaurant_id, template_name)
);
DROP TRIGGER IF EXISTS schedule_templates_touch_upd ON schedule_templates;
CREATE TRIGGER schedule_templates_touch_upd
BEFORE UPDATE ON schedule_templates
FOR EACH ROW EXECUTE FUNCTION trg_touch_updated_at();

CREATE TABLE IF NOT EXISTS schedule_template_shifts (
  id                    BIGSERIAL PRIMARY KEY,
  template_id           BIGINT NOT NULL REFERENCES schedule_templates(id) ON DELETE CASCADE,
  jobs_id               INT NOT NULL REFERENCES jobs(jobs_id) ON DELETE RESTRICT,
  skill_num             SMALLINT,                      -- optional: reference your skills by number
  day_of_week           week_day NOT NULL,
  time_in               TIME NOT NULL,
  time_out              TIME NOT NULL,
  comment               TEXT,
  dont_enforce_time_out BOOLEAN NOT NULL DEFAULT FALSE,
  CHECK (time_out <> time_in) -- equal means 0-length; cross-midnight is handled elsewhere
);
CREATE INDEX IF NOT EXISTS idx_template_shifts_template_day
  ON schedule_template_shifts(template_id, day_of_week);

-- ------------------------------------------------------------
-- 4) Weekly schedules (instances) + optional job filter
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS schedules (
  id                    BIGSERIAL PRIMARY KEY,
  restaurant_id         INT NOT NULL REFERENCES restaurants(restaurant_id) ON DELETE CASCADE,
  status                schedule_status NOT NULL DEFAULT 'draft',
  title                 TEXT,
  description           TEXT,
  start_date            DATE NOT NULL,
  end_date              DATE NOT NULL,
  based_on_template_id  BIGINT REFERENCES schedule_templates(id) ON DELETE SET NULL,
  based_on_schedule_id  BIGINT REFERENCES schedules(id) ON DELETE SET NULL,
  created_by            INT REFERENCES employees(employee_id),
  created_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (end_date >= start_date)
);
CREATE INDEX IF NOT EXISTS idx_schedules_restaurant_dates
  ON schedules(restaurant_id, start_date, end_date);
DROP TRIGGER IF EXISTS schedules_touch_upd ON schedules;
CREATE TRIGGER schedules_touch_upd
BEFORE UPDATE ON schedules
FOR EACH ROW EXECUTE FUNCTION trg_touch_updated_at();

-- Optional: which Jobs a schedule is filtered to (mirrors “Select Jobs” flow)
CREATE TABLE IF NOT EXISTS schedule_jobs (
  schedule_id   BIGINT NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
  jobs_id       INT NOT NULL REFERENCES jobs(jobs_id) ON DELETE RESTRICT,
  PRIMARY KEY (schedule_id, jobs_id)
);

-- ------------------------------------------------------------
-- 5) Projected sales per day (for labor % modeling)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS schedule_projected_sales (
  id            BIGSERIAL PRIMARY KEY,
  schedule_id   BIGINT NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
  day_date      DATE NOT NULL,
  projected_sales NUMERIC(14,2) NOT NULL DEFAULT 0,
  UNIQUE (schedule_id, day_date)
);
CREATE INDEX IF NOT EXISTS idx_projected_sales_sched_date
  ON schedule_projected_sales(schedule_id, day_date);

-- ------------------------------------------------------------
-- 6) Schedule rows (one per employee on a schedule)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS schedule_rows (
  id              BIGSERIAL PRIMARY KEY,
  schedule_id     BIGINT NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
  employee_id     INT NOT NULL REFERENCES employees(employee_id) ON DELETE RESTRICT,
  row_status      schedule_row_status NOT NULL DEFAULT 'active',
  total_minutes   INTEGER NOT NULL DEFAULT 0,           -- denormalized rollup
  total_shifts    SMALLINT NOT NULL DEFAULT 0,          -- denormalized rollup
  notes           TEXT,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (schedule_id, employee_id)
);
CREATE INDEX IF NOT EXISTS idx_schedule_rows_sched ON schedule_rows(schedule_id);
DROP TRIGGER IF EXISTS schedule_rows_touch_upd ON schedule_rows;
CREATE TRIGGER schedule_rows_touch_upd
BEFORE UPDATE ON schedule_rows
FOR EACH ROW EXECUTE FUNCTION trg_touch_updated_at();

-- ------------------------------------------------------------
-- 7) Shifts (per day per employee row)
-- Use DATE + TIME so special weeks & cross-month are natural.
-- Cross-midnight handled by minutes function below.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS schedule_shifts (
  id                    BIGSERIAL PRIMARY KEY,
  schedule_row_id       BIGINT NOT NULL REFERENCES schedule_rows(id) ON DELETE CASCADE,
  day_date              DATE NOT NULL,
  jobs_id               INT NOT NULL REFERENCES jobs(jobs_id) ON DELETE RESTRICT,
  skill_level_required  skill_level DEFAULT 'Zero',
  time_in               TIME NOT NULL,
  time_out              TIME NOT NULL,
  minutes_worked        INTEGER NOT NULL DEFAULT 0,       -- computed
  comment               TEXT,
  dont_enforce_time_out BOOLEAN NOT NULL DEFAULT FALSE,
  created_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_schedule_shifts_row_day
  ON schedule_shifts(schedule_row_id, day_date);
DROP TRIGGER IF EXISTS schedule_shifts_touch_upd ON schedule_shifts;
CREATE TRIGGER schedule_shifts_touch_upd
BEFORE UPDATE ON schedule_shifts
FOR EACH ROW EXECUTE FUNCTION trg_touch_updated_at();

-- ------------------------------------------------------------
-- 8) Derived minutes + row rollups + validations
-- ------------------------------------------------------------

-- Compute minutes; supports cross-midnight by adding 24h when out <= in
CREATE OR REPLACE FUNCTION schedule_shift_compute_minutes()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  mins integer;
BEGIN
  IF NEW.time_out > NEW.time_in THEN
    mins := EXTRACT(EPOCH FROM (NEW.time_out::interval - NEW.time_in::interval))/60;
  ELSE
    mins := EXTRACT(EPOCH FROM ((NEW.time_out::interval + interval '24 hours') - NEW.time_in::interval))/60;
  END IF;

  IF mins <= 0 THEN
    RAISE EXCEPTION 'Invalid shift duration (<= 0 minutes)';
  END IF;

  NEW.minutes_worked := mins;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS schedule_shifts_compute_minutes_bi ON schedule_shifts;
CREATE TRIGGER schedule_shifts_compute_minutes_bi
BEFORE INSERT OR UPDATE ON schedule_shifts
FOR EACH ROW EXECUTE FUNCTION schedule_shift_compute_minutes();

-- Recompute totals on the owning row
CREATE OR REPLACE FUNCTION schedule_row_recompute_totals(p_row_id BIGINT)
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  UPDATE schedule_rows r
  SET total_minutes = COALESCE(s.sum_minutes, 0),
      total_shifts  = COALESCE(s.cnt_shifts, 0),
      updated_at    = NOW()
  FROM (
    SELECT schedule_row_id,
           SUM(minutes_worked) AS sum_minutes,
           COUNT(*)            AS cnt_shifts
    FROM schedule_shifts
    WHERE schedule_row_id = p_row_id
    GROUP BY schedule_row_id
  ) s
  WHERE r.id = p_row_id;
END $$;

CREATE OR REPLACE FUNCTION trg_schedule_shifts_aiud_recompute()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  PERFORM schedule_row_recompute_totals(NEW.schedule_row_id);
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION trg_schedule_shifts_ad_recompute()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  PERFORM schedule_row_recompute_totals(OLD.schedule_row_id);
  RETURN OLD;
END $$;

DROP TRIGGER IF EXISTS schedule_shifts_ai_recompute ON schedule_shifts;
CREATE TRIGGER schedule_shifts_ai_recompute
AFTER INSERT ON schedule_shifts
FOR EACH ROW EXECUTE FUNCTION trg_schedule_shifts_aiud_recompute();

DROP TRIGGER IF EXISTS schedule_shifts_au_recompute ON schedule_shifts;
CREATE TRIGGER schedule_shifts_au_recompute
AFTER UPDATE ON schedule_shifts
FOR EACH ROW EXECUTE FUNCTION trg_schedule_shifts_aiud_recompute();

DROP TRIGGER IF EXISTS schedule_shifts_ad_recompute ON schedule_shifts;
CREATE TRIGGER schedule_shifts_ad_recompute
AFTER DELETE ON schedule_shifts
FOR EACH ROW EXECUTE FUNCTION trg_schedule_shifts_ad_recompute();

-- Ensure day_date is within schedule.start_date..end_date and prevent overlap per employee/day
CREATE OR REPLACE FUNCTION schedule_shift_validations()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  _row   schedule_rows;
  _sched schedules;
  _overlap BOOLEAN;
  _employee_avail BOOLEAN;
  _weekly_hours NUMERIC;
  _daily_hours NUMERIC;
  _enforcement schedule_enforcement_settings;
BEGIN
  SELECT * INTO _row FROM schedule_rows WHERE id = NEW.schedule_row_id;
  SELECT * INTO _sched FROM schedules WHERE id = _row.schedule_id;
  SELECT * INTO _enforcement FROM schedule_enforcement_settings WHERE restaurant_id = _sched.restaurant_id;

  -- Date range validation
  IF NEW.day_date < _sched.start_date OR NEW.day_date > _sched.end_date THEN
    RAISE EXCEPTION 'Shift date % outside schedule range %..%', NEW.day_date, _sched.start_date, _sched.end_date;
  END IF;

  -- Employee availability check
  SELECT EXISTS (
    SELECT 1 FROM employee_availability ea
    WHERE ea.employee_id = _row.employee_id 
      AND ea.day_of_week = EXTRACT(DOW FROM NEW.day_date)::text
      AND ea.is_available = TRUE
      AND NEW.time_in >= ea.start_time 
      AND NEW.time_out <= ea.end_time
  ) INTO _employee_avail;
  
  IF NOT _employee_avail THEN
    RAISE EXCEPTION 'Employee not available on % for shift time %-%', 
      NEW.day_date, NEW.time_in, NEW.time_out;
  END IF;

  -- Overlap validation (enhanced)
  SELECT EXISTS (
    SELECT 1
    FROM schedule_shifts s
    WHERE s.schedule_row_id = _row.id
      AND s.id <> COALESCE(NEW.id, -1)
      AND s.day_date = NEW.day_date
      AND NOT (
        -- treat cross-midnight intervals
        ( (NEW.time_out > NEW.time_in AND s.time_in >= NEW.time_out)
          OR (NEW.time_out <= NEW.time_in AND s.time_in >= (NEW.time_out + time '24:00')) )
        OR
        ( (s.time_out > s.time_in AND NEW.time_in >= s.time_out)
          OR (s.time_out <= s.time_in AND NEW.time_in >= (s.time_out + time '24:00')) )
      )
  ) INTO _overlap;

  IF _overlap THEN
    RAISE EXCEPTION 'Shift overlaps an existing shift for this employee on %', NEW.day_date;
  END IF;

  -- Weekly overtime check
  IF _enforcement.weekly_overtime_limit_hours > 0 THEN
    SELECT COALESCE(SUM(minutes_worked)/60.0, 0) + (NEW.minutes_worked/60.0)
    INTO _weekly_hours
    FROM schedule_shifts s
    JOIN schedule_rows sr ON sr.id = s.schedule_row_id
    WHERE sr.employee_id = _row.employee_id
      AND sr.schedule_id = _sched.id
      AND s.day_date BETWEEN _sched.start_date AND _sched.end_date
      AND s.id <> COALESCE(NEW.id, -1);
    
    IF _weekly_hours > _enforcement.weekly_overtime_limit_hours THEN
      RAISE EXCEPTION 'Employee scheduled for %.1f hours (limit: %.1f)', 
        _weekly_hours, _enforcement.weekly_overtime_limit_hours;
    END IF;
  END IF;

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS schedule_shifts_validate_bi ON schedule_shifts;
CREATE TRIGGER schedule_shifts_validate_bi
BEFORE INSERT OR UPDATE ON schedule_shifts
FOR EACH ROW EXECUTE FUNCTION schedule_shift_validations();

-- ------------------------------------------------------------
-- 9) Labor modeling view (hours, cost, labor % vs projected sales)
-- Uses a helper to pick employee pay rate matching the job slot.
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION employee_rate_for_job(p_employee_id INT, p_jobs_id INT)
RETURNS NUMERIC AS $$
DECLARE
  r employees%ROWTYPE;
  rate NUMERIC := 0;
BEGIN
  SELECT * INTO r FROM employees WHERE employee_id = p_employee_id;
  IF NOT FOUND THEN RETURN 0; END IF;

  IF r.job1 = p_jobs_id THEN RETURN COALESCE(r.pay_rate1,0); END IF;
  IF r.job2 = p_jobs_id THEN RETURN COALESCE(r.pay_rate2,0); END IF;
  IF r.job3 = p_jobs_id THEN RETURN COALESCE(r.pay_rate3,0); END IF;
  IF r.job4 = p_jobs_id THEN RETURN COALESCE(r.pay_rate4,0); END IF;
  IF r.job5 = p_jobs_id THEN RETURN COALESCE(r.pay_rate5,0); END IF;
  IF r.job6 = p_jobs_id THEN RETURN COALESCE(r.pay_rate6,0); END IF;

  RETURN 0;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Shortcut integration helper for quick shift creation
CREATE OR REPLACE FUNCTION get_job_shortcuts(p_jobs_id INT)
RETURNS TABLE (
  shortcut_num INT,
  clock_in TEXT,
  clock_out TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    1 as shortcut_num, shortcut1_clock_in, shortcut1_clock_out FROM jobs WHERE jobs_id = p_jobs_id AND shortcut1_clock_in != ''
  UNION ALL
  SELECT 2, shortcut2_clock_in, shortcut2_clock_out FROM jobs WHERE jobs_id = p_jobs_id AND shortcut2_clock_in != ''
  UNION ALL
  SELECT 3, shortcut3_clock_in, shortcut3_clock_out FROM jobs WHERE jobs_id = p_jobs_id AND shortcut3_clock_in != ''
  UNION ALL
  SELECT 4, shortcut4_clock_in, shortcut4_clock_out FROM jobs WHERE jobs_id = p_jobs_id AND shortcut4_clock_in != ''
  UNION ALL
  SELECT 5, shortcut5_clock_in, shortcut5_clock_out FROM jobs WHERE jobs_id = p_jobs_id AND shortcut5_clock_in != ''
  UNION ALL
  SELECT 6, shortcut6_clock_in, shortcut6_clock_out FROM jobs WHERE jobs_id = p_jobs_id AND shortcut6_clock_in != ''
  UNION ALL
  SELECT 7, shortcut7_clock_in, shortcut7_clock_out FROM jobs WHERE jobs_id = p_jobs_id AND shortcut7_clock_in != ''
  UNION ALL
  SELECT 8, shortcut8_clock_in, shortcut8_clock_out FROM jobs WHERE jobs_id = p_jobs_id AND shortcut8_clock_in != ''
  ORDER BY shortcut_num;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE VIEW v_schedule_labor_model AS
WITH per_shift AS (
  SELECT
    sch.id              AS schedule_id,
    sr.employee_id,
    ss.jobs_id,
    ss.day_date,
    ss.minutes_worked,
    (ss.minutes_worked/60.0)                       AS hours_worked,
    employee_rate_for_job(sr.employee_id, ss.jobs_id) AS hourly_rate,
    (ss.minutes_worked/60.0) * employee_rate_for_job(sr.employee_id, ss.jobs_id) AS labor_cost
  FROM schedule_shifts ss
  JOIN schedule_rows   sr  ON sr.id = ss.schedule_row_id
  JOIN schedules       sch ON sch.id = sr.schedule_id
),
roll_sched AS (
  SELECT
    schedule_id,
    SUM(hours_worked)  AS total_hours,
    SUM(labor_cost)    AS total_labor_cost
  FROM per_shift
  GROUP BY schedule_id
),
roll_sales AS (
  SELECT
    schedule_id,
    SUM(projected_sales) AS projected_sales
  FROM schedule_projected_sales
  GROUP BY schedule_id
)
SELECT
  s.id AS schedule_id,
  s.restaurant_id,
  s.title,
  s.start_date,
  s.end_date,
  r.total_hours,
  r.total_labor_cost,
  COALESCE(ps.projected_sales,0) AS projected_sales,
  CASE WHEN COALESCE(ps.projected_sales,0) > 0
       THEN ROUND((r.total_labor_cost / ps.projected_sales) * 100.0, 2)
       ELSE NULL END              AS labor_pct
FROM schedules s
LEFT JOIN roll_sched r ON r.schedule_id = s.id
LEFT JOIN roll_sales ps ON ps.schedule_id = s.id;

-- ------------------------------------------------------------
-- 10) Wire time_cards.schedule_id -> schedules (without breaking existing data)
-- ------------------------------------------------------------
DO $$
BEGIN
  -- add FK only if not present
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'time_cards' AND constraint_type = 'FOREIGN KEY'
      AND constraint_name = 'fk_time_cards_schedule_id'
  ) THEN
    ALTER TABLE time_cards
    ADD CONSTRAINT fk_time_cards_schedule_id
    FOREIGN KEY (schedule_id) REFERENCES schedules(id) ON DELETE SET NULL;
  END IF;
END$$;

-- ------------------------------------------------------------
-- 11) Add optional rights to your existing user_restaurant_access
-- ------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='user_restaurant_access' AND column_name='can_view_schedules'
  ) THEN
    ALTER TABLE user_restaurant_access
      ADD COLUMN can_view_schedules  BOOLEAN NOT NULL DEFAULT FALSE,
      ADD COLUMN can_edit_schedules  BOOLEAN NOT NULL DEFAULT FALSE,
      ADD COLUMN can_print_schedules BOOLEAN NOT NULL DEFAULT FALSE,
      ADD COLUMN can_approve_clocks  BOOLEAN NOT NULL DEFAULT FALSE;
  END IF;
END$$;

-- ------------------------------------------------------------
-- 12) QoL Indexes
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_sched_rows_employee ON schedule_rows(employee_id);
CREATE INDEX IF NOT EXISTS idx_sched_shifts_jobs   ON schedule_shifts(jobs_id);
CREATE INDEX IF NOT EXISTS idx_sched_proj_sales_sid ON schedule_projected_sales(schedule_id);

-- ------------------------------------------------------------
-- 13) Enhanced Indexes for Performance
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_schedule_shifts_employee_date 
  ON schedule_shifts(schedule_row_id, day_date, time_in, time_out);

CREATE INDEX IF NOT EXISTS idx_schedule_enforcement_restaurant 
  ON schedule_enforcement_settings(restaurant_id);

CREATE INDEX IF NOT EXISTS idx_employee_scheduling_prefs_employee 
  ON employee_scheduling_prefs(employee_id);

CREATE INDEX IF NOT EXISTS idx_schedule_templates_restaurant 
  ON schedule_templates(restaurant_id, template_name);

-- ------------------------------------------------------------
-- 14) Schedule Copy/Clone Functionality
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION clone_schedule(
  p_source_schedule_id BIGINT,
  p_new_start_date DATE,
  p_new_end_date DATE,
  p_new_title TEXT DEFAULT NULL
)
RETURNS BIGINT AS $$
DECLARE
  _new_schedule_id BIGINT;
  _source_schedule schedules%ROWTYPE;
BEGIN
  -- Get source schedule
  SELECT * INTO _source_schedule FROM schedules WHERE id = p_source_schedule_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Source schedule not found';
  END IF;

  -- Create new schedule
  INSERT INTO schedules (
    restaurant_id, title, start_date, end_date, 
    based_on_schedule_id, created_by, status
  ) VALUES (
    _source_schedule.restaurant_id,
    COALESCE(p_new_title, _source_schedule.title || ' (Copy)'),
    p_new_start_date,
    p_new_end_date,
    p_source_schedule_id,
    _source_schedule.created_by,
    'draft'
  ) RETURNING id INTO _new_schedule_id;

  -- Copy schedule rows and shifts (simplified - you'd want more logic here)
  INSERT INTO schedule_rows (schedule_id, employee_id, row_status)
  SELECT _new_schedule_id, employee_id, row_status
  FROM schedule_rows WHERE schedule_id = p_source_schedule_id;

  -- Copy shifts with date adjustment
  INSERT INTO schedule_shifts (
    schedule_row_id, day_date, jobs_id, skill_level_required,
    time_in, time_out, comment, dont_enforce_time_out
  )
  SELECT 
    (SELECT id FROM schedule_rows WHERE schedule_id = _new_schedule_id AND employee_id = sr.employee_id),
    ss.day_date + (p_new_start_date - _source_schedule.start_date),
    ss.jobs_id, ss.skill_level_required, ss.time_in, ss.time_out, ss.comment, ss.dont_enforce_time_out
  FROM schedule_shifts ss
  JOIN schedule_rows sr ON sr.id = ss.schedule_row_id
  WHERE sr.schedule_id = p_source_schedule_id;

  RETURN _new_schedule_id;
END;
$$ LANGUAGE plpgsql;

-- ------------------------------------------------------------
-- 15) Quick Schedule Creation from Job Shortcuts
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION create_shift_from_shortcut(
  p_schedule_row_id BIGINT,
  p_day_date DATE,
  p_jobs_id INT,
  p_shortcut_num INT
)
RETURNS BIGINT AS $$
DECLARE
  _shortcut RECORD;
  _shift_id BIGINT;
BEGIN
  -- Get the shortcut times
  SELECT * INTO _shortcut FROM get_job_shortcuts(p_jobs_id) WHERE shortcut_num = p_shortcut_num;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Shortcut % not found for job %', p_shortcut_num, p_jobs_id;
  END IF;

  -- Create the shift
  INSERT INTO schedule_shifts (
    schedule_row_id, day_date, jobs_id, time_in, time_out
  ) VALUES (
    p_schedule_row_id, p_day_date, p_jobs_id, 
    _shortcut.clock_in::time, _shortcut.clock_out::time
  ) RETURNING id INTO _shift_id;

  RETURN _shift_id;
END;
$$ LANGUAGE plpgsql;

-- Done.
