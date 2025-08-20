import { RestaurantSettings } from '@/components/layout/DashboardLayout';

export function calculatePayPeriod(settings: RestaurantSettings): { from: Date, to: Date } {
  const today = new Date();

  if (settings.payroll_type === 'Continuous') {
    const startDate = new Date(settings.continuous_start_date || '');
    const length = settings.continuous_length || 7;

    while (startDate <= today) {
      startDate.setDate(startDate.getDate() + length);
    }
    startDate.setDate(startDate.getDate() - length);

    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + length - 1);

    return { from: startDate, to: endDate };
  } else {
    // BiMonthly
    const startDay = settings.bi_monthly_start_date || 1;
    const endDay = settings.bi_monthly_end_date || 15;
    const currentDay = today.getDate();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    let periodStart: Date, periodEnd: Date;

    if (currentDay >= startDay && currentDay <= endDay) {
      periodStart = new Date(currentYear, currentMonth, startDay);
      periodEnd = new Date(currentYear, currentMonth, endDay);
    } else {
      periodStart = new Date(currentYear, currentMonth, endDay + 1);
      periodEnd = new Date(currentYear, currentMonth + 1, startDay - 1);
    }

    return { from: periodStart, to: periodEnd };
  }
} 