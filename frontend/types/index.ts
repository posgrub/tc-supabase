export interface Restaurant {
  restaurant_id: number;
  restaurant_name: string;
  address: string;
  phone: string;
  company_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface RestaurantSettings {
  restaurant_settings_id: number;
  restaurant_id: number;
  address: string;
  state: string;
  city: string;
  zip_code: string;
  employee_id_mask1: string;
  employee_id_mask2: string;
  id1_mandatory: boolean;
  id2_mandatory: boolean;
  minimum_wage: number;
  automatic_clock_out: Date | null;
  payroll_type: 'Continuous' | 'BiMonthly';
  continuous_start_date: Date | null;
  continuous_length: number;
  bi_monthly_start_date: number;
  bi_monthly_end_date: number;
  bi_monthly_day_of_week: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  overtime_daily_hours: number;
  overtime_double_hours: number;
  overtime_weekly_hours: number;
  overtime_6th_day_rate: number;
  overtime_7th_day_rate: number;
  overtime_weighted_average: boolean;
  certification_name1: string;
  certification_enforce1: boolean;
  certification_name2: string;
  certification_enforce2: boolean;
  time_zone: 'UTC' | 'US/Eastern' | 'US/Central' | 'US/Mountain' | 'US/Pacific' | 'America/New_York' | 'America/Chicago' | 'America/Denver' | 'America/Los_Angeles';
}

export interface restaurant_settings {
  restaurant_settings_id: number;
  restaurant_id: number;
  address: string;
  state: string;
  city: string;
  zip_code: string;
  employee_id_mask1: string;
  employee_id_mask2: string;
  id1_mandatory: boolean;
  id2_mandatory: boolean;
  minimum_wage: number;
  automatic_clock_out: string | null;
  payroll_type: 'Continuous' | 'BiMonthly';
  continuous_start_date: string | null;
  continuous_length: number;
  bi_monthly_start_date: number;
  bi_monthly_end_date: number;
  bi_monthly_day_of_week: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
  overtime_daily_hours: number;
  overtime_double_hours: number;
  overtime_weekly_hours: number;
  overtime_6th_day_rate: number;
  overtime_7th_day_rate: number;
  overtime_weighted_average: boolean;
  certification_name1: string | null;
  certification_enforce1: boolean;
  certification_name2: string | null;
  certification_enforce2: boolean;
  time_zone: string;
} 