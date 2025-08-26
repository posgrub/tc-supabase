import express, { Request } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth';
import { z } from 'zod';
import { DateTime } from 'luxon';
import { 
  logTimeCardCreation, 
  logClockIn, 
  logClockOut, 
  logBreakOperation, 
  logTimeCardEdit, 
  logTimeCardDeletion, 
  logTimeCardRestoration,
  getIpAddress, 
  getUserAgent,
  logUserAction
} from '../utils/logging';

// Extend Express Request type to include user
interface AuthenticatedRequest extends Request {
  user?: {
    id?: number | string;
    userId?: number | string;
    employee_id?: number;
    // Add other user properties as needed
  };
}

const router = express.Router();
const prisma = new PrismaClient();

// Schema for validating time card data
const timeCardSchema = z.object({
  restaurant_id: z.number(),
  owner_id: z.number(),
  jobs_id: z.number(),
  pay_rate: z.number(),
  time_in: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/),
  time_out: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/).or(z.null()),
  break1_time_in: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Invalid time format (HH:mm or HH:mm:ss)").nullable(),
  break1_time_out: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Invalid time format (HH:mm or HH:mm:ss)").nullable(),
  break2_time_in: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Invalid time format (HH:mm or HH:mm:ss)").nullable(),
  break2_time_out: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Invalid time format (HH:mm or HH:mm:ss)").nullable(),
  adjustment1: z.number().optional(),
  adjustment2: z.number().optional(),
  adjustment3: z.number().optional(),
  adjustment4: z.number().optional(),
  break1_new_time_in: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Invalid time format (HH:mm or HH:mm:ss)").nullable().optional(),
  break1_new_time_out: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Invalid time format (HH:mm or HH:mm:ss)").nullable().optional(),
  break2_new_time_in: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Invalid time format (HH:mm or HH:mm:ss)").nullable().optional(),
  break2_new_time_out: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Invalid time format (HH:mm or HH:mm:ss)").nullable().optional(),
});

// Helper function to get restaurant timezone
async function getRestaurantTimeZone(restaurantId: number): Promise<string> {
  const settings = await prisma.restaurant_settings.findUnique({
    where: { restaurant_id: restaurantId },
    select: { time_zone: true }
  });
  // Convert underscore to forward slash and ensure proper format
  const timeZone = (settings?.time_zone || 'UTC').replace('_', '/');
  return timeZone;
}

// Helper to convert 'HH:mm' or 'HH:mm:ss' to ISO string for @db.Time()
function toISOTime(time: string | null): string | null {
  if (!time) return null;
  // Ensure seconds are present
  if (/^\d{2}:\d{2}$/.test(time)) time += ':00';
  // Return as ISO string with a fixed date
  return `1970-01-01T${time}.000Z`;
}

// Helper function to combine date and time as entered (no time zone conversion)
function combineDateAndTime(date: string, time: string): Date {
  // Accepts date as 'YYYY-MM-DD' and time as 'HH:mm' or 'HH:mm:ss'
  if (!date || !time) throw new Error('Missing date or time');
  // Ensure seconds are present
  if (/^\d{2}:\d{2}$/.test(time)) time += ':00';
  return new Date(`${date}T${time}`);
}

// Add this function after the combineDateAndTime function
async function checkOverlappingTimeCards(
  employeeId: number,
  timeIn: Date,
  timeOut: Date | null,
  excludeTimeCardId?: string
): Promise<boolean> {
  try {
    console.log('Checking for overlapping time cards:', {
      employeeId,
      timeIn: timeIn.toISOString(),
      timeOut: timeOut?.toISOString(),
      excludeTimeCardId
    });

    // PATCH: If timeOut is null (open time card), skip overlap check and return false
    if (!timeOut) {
      return false;
    }

    const whereClause: any = {
      owner_id: employeeId,
      deleted: false,
    };

    if (timeOut) {
      // If we have a timeOut, check for any overlapping shifts
      whereClause.OR = [
        {
          AND: [
            { time_in: { lte: timeOut } },
            { time_out: { gte: timeIn } }
          ]
        },
        {
          time_in: { lte: timeIn },
          time_out: null
        }
      ];
    } else {
      // If we don't have a timeOut (clocking in), check if employee is already clocked in
      whereClause.time_out = null;
    }

    // If we're updating an existing time card, exclude it from the overlap check
    if (excludeTimeCardId) {
      whereClause.NOT = {
        time_card_id: BigInt(excludeTimeCardId)
      };
    }

    const overlapping = await prisma.time_cards.findFirst({
      where: whereClause,
      select: {
        time_card_id: true,
        time_in: true,
        time_out: true
      }
    });

    if (overlapping) {
      console.log('Found overlapping time card:', overlapping);
      return true;
    }

    return false;
  } catch (error) {
    console.error('Error checking for overlapping time cards:', error);
    throw error;
  }
}

// Helper to parse 'HH:mm' or 'HH:mm:ss' to Date object in a specific time zone
function parseTimeInZone(date: string, time: string, timeZone: string): Date {
  const [h, m, s] = time.split(':');
  const [year, month, day] = date.split('-').map(Number);
  return DateTime.fromObject(
    {
      year,
      month,
      day,
      hour: Number(h),
      minute: Number(m),
      second: Number(s || '0'),
    },
    { zone: timeZone }
  ).toJSDate();
}

// Helper to determine correct date for break time (handles overnight shifts)
function getBreakDate(timeInDate: string, timeOutDate: string, breakTime: string, timeIn: string, timeOut: string): string {
  // If break time is less than time in, and shift crosses midnight, use timeOutDate
  if (breakTime < timeIn && timeOut > timeIn) {
    return timeOutDate;
  }
  return timeInDate;
}

// Get time cards for an employee within a date range
router.get('/:restaurantId/:employeeId', async (req, res) => {
  try {
    const { restaurantId, employeeId } = req.params;
    const { from, to } = req.query;

    console.group('Time Cards Fetch Debug');
    console.log('Raw params:', {
      restaurantId,
      employeeId,
      from,
      to
    });

    // Validate input parameters
    if (!restaurantId || !employeeId) {
      console.error('Missing required parameters');
      console.groupEnd();
      return res.status(400).json({ error: 'Restaurant ID and Employee ID are required' });
    }

    // Base query conditions
    const whereConditions = {
      restaurant_id: parseInt(restaurantId),
      owner_id: parseInt(employeeId),
      deleted: false
    };

    // Add date range if provided
    if (from && to && typeof from === 'string' && typeof to === 'string') {
      console.log('Processing date range...');
      
      // Create Date objects for the start and end of the days
      const fromDate = new Date(from);
      fromDate.setUTCHours(0, 0, 0, 0);
      
      const toDate = new Date(to);
      toDate.setUTCHours(23, 59, 59, 999);

      console.log('Processed date range:', {
        fromDate: fromDate.toISOString(),
        toDate: toDate.toISOString()
      });

      Object.assign(whereConditions, {
        time_in: {
          gte: fromDate,
          lte: toDate
        }
      });
    } else {
      console.log('No date range provided, using current pay period');
      // Default to current pay period if no date range provided
      const today = new Date();
      const startOfWeek = new Date(today);
      startOfWeek.setUTCDate(today.getUTCDate() - today.getUTCDay() + 1); // Monday
      startOfWeek.setUTCHours(0, 0, 0, 0);
      
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setUTCDate(startOfWeek.getUTCDate() + 6); // Sunday
      endOfWeek.setUTCHours(23, 59, 59, 999);

      console.log('Default date range:', {
        startOfWeek: startOfWeek.toISOString(),
        endOfWeek: endOfWeek.toISOString()
      });

      Object.assign(whereConditions, {
        time_in: {
          gte: startOfWeek,
          lte: endOfWeek
        }
      });
    }

    console.log('Final query conditions:', whereConditions);

    const timeCards = await prisma.time_cards.findMany({
      where: whereConditions,
      orderBy: {
        time_in: 'desc'
      },
      include: {
        jobs: true
      }
    });

    console.log(`Found ${timeCards.length} time cards`);
    if (timeCards.length > 0) {
      console.log('First time card:', {
        time_card_id: timeCards[0].time_card_id,
        time_in: timeCards[0].time_in,
        time_out: timeCards[0].time_out,
        job_name: timeCards[0].jobs?.name
      });
    }

    console.groupEnd();
    // Convert BigInt values to strings before sending response
    const serializedTimeCards = timeCards.map(card => {
      const base = {
        ...card,
        time_card_id: card.time_card_id.toString(),
        jobs: card.jobs ? {
          ...card.jobs,
          jobs_id: card.jobs.jobs_id.toString()
        } : null,
        total_hours: card.total_time !== undefined && card.total_time !== null ? Number(card.total_time) : 0,
        regular_pay: card.regular_pay !== undefined && card.regular_pay !== null ? Number(card.regular_pay) : 0,
        overtime_pay: [card.daily_ot_pay, card.weekly_ot_pay, card.double_ot_pay, card.seventh_day_ot_pay, card.sixth_day_ot_pay]
          .map(v => (v !== undefined && v !== null) ? Number(v) : 0).reduce((a, b) => a + b, 0),
        total_pay: card.cost !== undefined && card.cost !== null ? Number(card.cost) : 0
      };
      // Type guard for employees
      const hasEmployeeFields = (emp: any): emp is { first_name: string; last_name: string; employee_id: number|string } =>
        emp && typeof emp === 'object' && 'first_name' in emp && 'last_name' in emp && 'employee_id' in emp;
      if ('employees' in card && hasEmployeeFields(card.employees)) {
        return {
          ...base,
          employees: {
            first_name: card.employees.first_name ?? '',
            last_name: card.employees.last_name ?? '',
            employee_id: card.employees.employee_id?.toString() ?? ''
          }
        };
      } else {
        return {
          ...base,
          employees: { first_name: '', last_name: '', employee_id: '' }
        };
      }
    });
    
    res.json(serializedTimeCards);
  } catch (error) {
    console.error('Error fetching time cards:', error);
    console.groupEnd();
    res.status(500).json({ error: 'Failed to fetch time cards' });
  }
});

// Create a new time card
router.post('/', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { restaurant_id, owner_id, jobs_id, time_in, time_out, break1_time_in, break1_time_out, break2_time_in, break2_time_out, adjustment1, adjustment2, adjustment3, adjustment4 } = req.body;

    console.log('[POST /timecards] Incoming body:', req.body);

    // Validate required fields
    if (!restaurant_id || !owner_id || !jobs_id || !time_in) {
      console.error('[POST /timecards] Missing required fields:', { restaurant_id, owner_id, jobs_id, time_in });
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // time_out is now optional, so we don't check for it here

    console.group('[POST /timecards] Time Card Creation Debug');
    console.log('Received request body:', req.body);

    // Validate the request body
    let data;
    try {
      data = timeCardSchema.parse(req.body);
      console.log('Validated data:', data);
    } catch (zodErr) {
      console.error('[POST /timecards] Zod validation error:', zodErr);
      return res.status(400).json({ error: 'Invalid time card data', details: zodErr.errors });
    }
    
    // Get job details to calculate overtime rates
    const job = await prisma.jobs.findUnique({
      where: { jobs_id: data.jobs_id },
      select: { 
        overtime_daily: true,
        overtime_weekly: true,
        overtime_double: true
      }
    });
    console.log('[POST /timecards] Job lookup result:', job);

    if (!job) {
      console.error('[POST /timecards] Invalid job ID:', data.jobs_id);
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    // Get restaurant settings for overtime threshold
    const restaurantSettings = await prisma.restaurant_settings.findUnique({
      where: { restaurant_id: data.restaurant_id },
      select: { 
        overtime_daily_hours: true,
        overtime_weekly_hours: true,
        overtime_double_hours: true,
        overtime_7th_day_rate: true,
        overtime_6th_day_rate: true,
        continuous_start_date: true,
        continuous_length: true
      }
    });
    console.log('[POST /timecards] Restaurant settings lookup result:', restaurantSettings);

    if (!restaurantSettings) {
      console.error('[POST /timecards] Restaurant settings not found:', data.restaurant_id);
      return res.status(400).json({ error: 'Restaurant settings not found' });
    }

    // Calculate overtime rates
    const daily_ot_rate = Number(data.pay_rate) * Number(job.overtime_daily);
    const weekly_ot_rate = Number(data.pay_rate) * Number(job.overtime_weekly);
    const double_ot_rate = Number(data.pay_rate) * Number(job.overtime_double);
    const seventh_day_ot_rate = Number(data.pay_rate) * Number(restaurantSettings.overtime_7th_day_rate || 0);
    const sixth_day_ot_rate = Number(data.pay_rate) * Number(restaurantSettings.overtime_6th_day_rate || 0);
    
    // Additional validation for time_in
    if (!data.time_in || !data.time_in.includes('T')) {
      return res.status(400).json({ 
        error: 'Invalid time_in format. Must be in ISO format (YYYY-MM-DDTHH:mm:ss)' 
      });
    }

    // Get restaurant timezone
    const timeZone = await getRestaurantTimeZone(data.restaurant_id);
    console.log('Restaurant timezone:', timeZone);

    // Parse dates from the input strings using the same logic as edit route
    const timeIn = combineDateAndTime(
      data.time_in.split('T')[0],
      data.time_in.split('T')[1].slice(0, 5)
    );
    
    let timeOut = null;
    if (data.time_out) {
      timeOut = combineDateAndTime(
        data.time_out.split('T')[0],
        data.time_out.split('T')[1].slice(0, 5)
      );
    }
    
    console.log('Parsed times:', {
      timeIn: timeIn.toISOString(),
      timeOut: timeOut?.toISOString() || null
    });

    // Check for overlapping time cards
    const hasOverlap = await checkOverlappingTimeCards(
      data.owner_id, 
      timeIn, 
      timeOut
    );
    console.log('Overlap check result:', hasOverlap);
    if (hasOverlap) {
      return res.status(400).json({ 
        error: 'Overlapping time card exists for this employee during the specified time period' 
      });
    }

    // LOG: No overlap, proceeding to create time card
    console.log('[POST /timecards] No overlap, proceeding to create time card');

    // --- Break time validations (backend robust logic) ---
    if (data.time_in && data.time_out) {
      // Always fetch the dynamic time zone for this restaurant
      const timeZone = await getRestaurantTimeZone(data.restaurant_id);
      // Parse shift start and end in the restaurant's time zone
      const shiftStart = DateTime.fromISO(data.time_in, { zone: timeZone });
      const shiftEnd = DateTime.fromISO(data.time_out, { zone: timeZone });

      // Helper to parse break time in the same day as shiftStart
      function parseBreakTime(breakTime: string): DateTime {
        const [hour, minute, second] = breakTime.split(':');
        return DateTime.fromObject({
          year: shiftStart.year,
          month: shiftStart.month,
          day: shiftStart.day,
          hour: Number(hour),
          minute: Number(minute),
          second: Number(second || '0'),
        }, { zone: timeZone });
      }

      // Break 1
      if (data.break1_time_in || data.break1_time_out) {
        if (!data.break1_time_in || !data.break1_time_out) {
          return res.status(400).json({ error: 'Both Break 1 On and Off are required if either is set.' });
        }
        const break1Start = parseBreakTime(data.break1_time_in);
        const break1End = parseBreakTime(data.break1_time_out);
        if (break1Start < shiftStart) return res.status(400).json({ error: 'Break 1 On cannot be before Clock In.' });
        if (break1End > shiftEnd) return res.status(400).json({ error: 'Break 1 Off cannot be after Clock Out.' });
        if (break1End <= break1Start) return res.status(400).json({ error: 'Break 1 Off must be after Break 1 On.' });
      }
      // Break 2
      if (data.break2_time_in || data.break2_time_out) {
        if (!data.break2_time_in || !data.break2_time_out) {
          return res.status(400).json({ error: 'Both Break 2 On and Off are required if either is set.' });
        }
        const break2Start = parseBreakTime(data.break2_time_in);
        const break2End = parseBreakTime(data.break2_time_out);
        if (break2Start < shiftStart) return res.status(400).json({ error: 'Break 2 On cannot be before Clock In.' });
        if (break2End > shiftEnd) return res.status(400).json({ error: 'Break 2 Off cannot be after Clock Out.' });
        if (break2End <= break2Start) return res.status(400).json({ error: 'Break 2 Off must be after Break 2 On.' });
      }
    }

    // Initialize all pay-related and time variables to 0 to avoid ReferenceError
    let regularTime = 0;
    let breakTime = 0;
    let totalTime = 0;
    let dailyOvertime = 0;
    let weeklyOvertime = 0;
    let doubleOvertime = 0;
    let seventh_day_overtime = 0;
    let sixth_day_overtime = 0;
    let regular_pay = 0;
    let cost = 0;
    let daily_ot_pay = 0;
    let weekly_ot_pay = 0;
    let double_ot_pay = 0;
    let seventh_day_ot_pay = 0;
    let sixth_day_ot_pay = 0;

    if (timeOut) {
      // Calculate total hours worked
      const totalHours = (timeOut.getTime() - timeIn.getTime()) / (1000 * 60 * 60);

      // Calculate break time if breaks exist
      if (data.break1_new_time_in && data.break1_new_time_out) {
        const break1In = combineDateAndTime(data.time_in.split('T')[0], data.break1_new_time_in);
        const break1Out = combineDateAndTime(data.time_in.split('T')[0], data.break1_new_time_out);
        breakTime += (break1Out.getTime() - break1In.getTime()) / (1000 * 60 * 60);
      } else if (data.break1_time_in && data.break1_time_out) {
        const break1In = combineDateAndTime(data.time_in.split('T')[0], data.break1_time_in);
        const break1Out = combineDateAndTime(data.time_in.split('T')[0], data.break1_time_out);
        breakTime += (break1Out.getTime() - break1In.getTime()) / (1000 * 60 * 60);
      }

      if (data.break2_new_time_in && data.break2_new_time_out) {
        const break2In = combineDateAndTime(data.time_in.split('T')[0], data.break2_new_time_in);
        const break2Out = combineDateAndTime(data.time_in.split('T')[0], data.break2_new_time_out);
        breakTime += (break2Out.getTime() - break2In.getTime()) / (1000 * 60 * 60);
      } else if (data.break2_time_in && data.break2_time_out) {
        const break2In = combineDateAndTime(data.time_in.split('T')[0], data.break2_time_in);
        const break2Out = combineDateAndTime(data.time_in.split('T')[0], data.break2_time_out);
        breakTime += (break2Out.getTime() - break2In.getTime()) / (1000 * 60 * 60);
      }

      // Calculate total time after breaks
      totalTime = totalHours - breakTime;

      console.log('Time calculations:', {
        timeIn: timeIn.toISOString(),
        timeOut: timeOut?.toISOString() || null,
        totalHours,
        breakTime,
        totalTime
      });

      // Calculate regular time (non-overtime hours)
      if (restaurantSettings.overtime_daily_hours && Number(restaurantSettings.overtime_daily_hours) > 0) {
        regularTime = Math.min(totalTime, Number(restaurantSettings.overtime_daily_hours));
        dailyOvertime = Math.max(0, totalTime - Number(restaurantSettings.overtime_daily_hours));
        daily_ot_pay = dailyOvertime * daily_ot_rate;
      } else {
        regularTime = totalTime;
      }

      // Calculate regular pay
      const regular_pay = regularTime * Number(data.pay_rate);

      // Calculate double overtime if threshold is set
      if (restaurantSettings.overtime_double_hours && Number(restaurantSettings.overtime_double_hours) > 0) {
        doubleOvertime = Math.max(0, totalTime - Number(restaurantSettings.overtime_double_hours));
        double_ot_pay = doubleOvertime * double_ot_rate;
      }

      // Calculate weekly overtime if threshold is set
      if (restaurantSettings.overtime_weekly_hours && Number(restaurantSettings.overtime_weekly_hours) > 0) {
        // Get the start of the pay period based on continuous_start_date
        const payPeriodStart = restaurantSettings.continuous_start_date ? new Date(restaurantSettings.continuous_start_date) : new Date();
        const payPeriodLength = restaurantSettings.continuous_length || 7;
        
        // Calculate which week in the pay period this time card falls into
        const timeZone = await getRestaurantTimeZone(data.restaurant_id);
        const timeCardDate = new Date(data.time_in);
        // Normalize payPeriodStartDate to midnight in the restaurant's timezone
        const payPeriodStartDate = DateTime.fromJSDate(new Date(payPeriodStart)).setZone(timeZone).startOf('day').toJSDate();
        const timeCardDateStart = DateTime.fromJSDate(timeCardDate).setZone(timeZone).startOf('day').toJSDate();
        const daysSincePayPeriodStart = Math.floor((timeCardDateStart.getTime() - payPeriodStartDate.getTime()) / (24 * 60 * 60 * 1000));
        const weekNumber = Math.floor(daysSincePayPeriodStart / 7);
        // Calculate weekStart and weekEnd at midnight in the restaurant's timezone
        const weekStart = DateTime.fromJSDate(payPeriodStartDate).plus({ days: weekNumber * 7 }).startOf('day').toJSDate();
        const weekEnd = DateTime.fromJSDate(weekStart).plus({ days: 7 }).startOf('day').toJSDate();
        
        console.log('Weekly overtime calculation:', {
          payPeriodStart: payPeriodStart.toISOString(),
          timeCardDate: timeCardDate.toISOString(),
          daysSincePayPeriodStart,
          weekNumber,
          weekStart: weekStart.toISOString(),
          weekEnd: weekEnd.toISOString()
        });
        
        // Find all time cards for this employee in the specific week
        const weekTimeCards = await prisma.time_cards.findMany({
          where: {
            owner_id: data.owner_id,
            restaurant_id: data.restaurant_id,
            time_in: {
              gte: weekStart,
              lte: weekEnd
            },
            deleted: false
          },
          select: {
            total_time: true,
            time_card_id: true,
            time_in: true
          }
        });

        // Calculate total hours worked in the week
        const totalWeekHours = weekTimeCards.reduce((sum, card) => sum + Number(card.total_time), 0);
        
        console.log('Weekly hours calculation:', {
          weekTimeCards: weekTimeCards.map(card => ({
            time_in: card.time_in,
            total_time: card.total_time
          })),
          totalWeekHours,
          overtimeThreshold: Number(restaurantSettings.overtime_weekly_hours)
        });
        
        // Calculate weekly overtime
        weeklyOvertime = Math.max(0, totalWeekHours - Number(restaurantSettings.overtime_weekly_hours));
        weekly_ot_pay = weeklyOvertime * weekly_ot_rate;

        console.log('Weekly overtime results:', {
          weeklyOvertime,
          weekly_ot_rate,
          weekly_ot_pay
        });

        // Calculate seventh day overtime
        seventh_day_overtime = 0;
        seventh_day_ot_pay = 0;

        // Count days worked in the week
        const daysWorked = new Set(weekTimeCards.map(card => 
          card.time_in ? new Date(card.time_in).toISOString().split('T')[0] : null
        ).filter(Boolean)).size;

        // If this is the 7th day worked in the week, all hours are at 7th day rate
        if (daysWorked === 7) {
          seventh_day_overtime = totalTime;
          seventh_day_ot_pay = seventh_day_overtime * seventh_day_ot_rate;
        }
        // If this is the 6th day worked in the week, all hours are at 6th day rate
        else if (daysWorked === 6) {
          sixth_day_overtime = totalTime;
          sixth_day_ot_pay = sixth_day_overtime * sixth_day_ot_rate;
        }

        console.log('Sixth/Seventh day overtime calculation:', {
          daysWorked,
          sixth_day_overtime,
          sixth_day_ot_rate,
          sixth_day_ot_pay,
          seventh_day_overtime,
          seventh_day_ot_rate,
          seventh_day_ot_pay
        });
      }

      // Calculate total cost (regular pay + all overtime pay)
      const cost = regular_pay + daily_ot_pay + weekly_ot_pay + double_ot_pay + seventh_day_ot_pay + sixth_day_ot_pay;
      
      // Set overhead to 0 for now
      const overhead = 0;
      
      // Calculate total burdened cost (cost + overhead)
      const total_cost = cost + overhead;

      console.log('Pay calculations:', {
        regularTime,
        regular_pay,
        dailyOvertime,
        daily_ot_pay,
        weeklyOvertime,
        weekly_ot_pay,
        doubleOvertime,
        double_ot_pay,
        seventh_day_overtime,
        seventh_day_ot_pay,
        sixth_day_overtime,
        sixth_day_ot_pay,
        cost,
        overhead,
        total_cost
    });
    } // Close if (timeOut) block

    // After all calculations, ensure regular_pay and cost are always set correctly
    if (regularTime > 0 && data.pay_rate) {
      regular_pay = regularTime * Number(data.pay_rate);
    }
    // Ensure all *_rate fields are numbers (never null)
    const safe_daily_ot_rate = daily_ot_rate ?? 0;
    const safe_weekly_ot_rate = weekly_ot_rate ?? 0;
    const safe_double_ot_rate = double_ot_rate ?? 0;
    const safe_seventh_day_ot_rate = seventh_day_ot_rate ?? 0;
    const safe_sixth_day_ot_rate = sixth_day_ot_rate ?? 0;
    // Recalculate cost to always include regular_pay
    cost = regular_pay + daily_ot_pay + weekly_ot_pay + double_ot_pay + seventh_day_ot_pay + sixth_day_ot_pay;

    // Create the time card
    console.log('[POST /timecards] About to call prisma.time_cards.create with data:', {
      ...data,
      time_in: timeIn,
      time_out: timeOut || null,
      delete_count: 0, // Ensure delete_count is always set to 0 for new cards
      total_time: totalTime,
      daily_overtime: dailyOvertime,
      weekly_overtime: weeklyOvertime,
      double_overtime: doubleOvertime,
      seventh_day_overtime: seventh_day_overtime,
      sixth_day_overtime: sixth_day_overtime,
      daily_ot_pay: daily_ot_pay,
      weekly_ot_pay: weekly_ot_pay,
      double_ot_pay: double_ot_pay,
      seventh_day_ot_pay: seventh_day_ot_pay,
      sixth_day_ot_pay: sixth_day_ot_pay,
      regular_time: regularTime,
      regular_pay: regular_pay,
      cost: cost,
      daily_ot_rate: safe_daily_ot_rate,
      weekly_ot_rate: safe_weekly_ot_rate,
      double_ot_rate: safe_double_ot_rate,
      seventh_day_ot_rate: safe_seventh_day_ot_rate,
      sixth_day_ot_rate: safe_sixth_day_ot_rate
    });
    const timeCard = await prisma.time_cards.create({
      data: {
        ...data,
        time_in: timeIn,
        time_out: timeOut || null,
        delete_count: 0, // Ensure delete_count is always set to 0 for new cards
        total_time: totalTime,
        daily_overtime: dailyOvertime,
        weekly_overtime: weeklyOvertime,
        double_overtime: doubleOvertime,
        seventh_day_overtime: seventh_day_overtime,
        sixth_day_overtime: sixth_day_overtime,
        daily_ot_pay: daily_ot_pay,
        weekly_ot_pay: weekly_ot_pay,
        double_ot_pay: double_ot_pay,
        seventh_day_ot_pay: seventh_day_ot_pay,
        sixth_day_ot_pay: sixth_day_ot_pay,
        regular_time: regularTime,
        regular_pay: regular_pay,
        cost: cost,
        daily_ot_rate: safe_daily_ot_rate,
        weekly_ot_rate: safe_weekly_ot_rate,
        double_ot_rate: safe_double_ot_rate,
        seventh_day_ot_rate: safe_seventh_day_ot_rate,
        sixth_day_ot_rate: safe_sixth_day_ot_rate
      },
    });
    console.log('[POST /timecards] Created time card:', timeCard);
    console.groupEnd();

    // Convert BigInt to string before sending response
    const responseData = {
      ...timeCard,
      time_card_id: timeCard.time_card_id.toString()
    };

    // === LOGGING: Log the creation ===
    try {
      const authReq = req as AuthenticatedRequest;
      let userId: bigint | undefined = undefined;
      const rawId = authReq.user?.id ?? authReq.user?.userId;
      if (rawId && !isNaN(Number(rawId))) {
        userId = BigInt(rawId);
      }
      const userEmail = (authReq.user as any)?.user_email || (authReq.user as any)?.email || (authReq.user as any)?.email_address || 'UNKNOWN';
      // Define user-editable fields
      const userEditableFields = [
        'time_in', 'time_out',
        'break1_time_in', 'break1_time_out',
        'break2_time_in', 'break2_time_out',
        'break1_new_time_in', 'break1_new_time_out',
        'break2_new_time_in', 'break2_new_time_out',
        'pay_rate', 'jobs_id',
        'adjustment1', 'adjustment2', 'adjustment3', 'adjustment4'
      ];
      // Build fields object for initial values
      const fields: Record<string, { old: null, new: any }> = {};
      for (const key of userEditableFields) {
        fields[key] = { old: null, new: (timeCard as any)[key] };
      }
      await logTimeCardCreation(
        timeCard.time_card_id,
        timeCard.restaurant_id,
        timeCard.owner_id ?? 0,
        false, // isEmployeeAction (admin/user)
        userId,
        getIpAddress(req) || undefined,
        getUserAgent(req) || undefined,
        { source: userEmail, fields }
      );
    } catch (loggingError) {
      console.error('Logging error during time card creation:', loggingError);
    }

    res.status(201).json(responseData);
  } catch (error) {
    console.error('[POST /timecards] Outer error:', error);
    if (error instanceof z.ZodError) {
      console.log('Validation errors:', error.errors);
      res.status(400).json({ error: 'Invalid time card data', details: error.errors });
    } else {
      res.status(500).json({ error: 'Failed to create time card', details: error });
    }
  }
});

// Update a time card
router.put('/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const data = timeCardSchema.parse(req.body);
    
    // Get job details to calculate overtime rates
    const job = await prisma.jobs.findUnique({
      where: { jobs_id: data.jobs_id },
      select: { 
        overtime_daily: true,
        overtime_weekly: true,
        overtime_double: true
      }
    });

    if (!job) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    // Get restaurant settings for overtime threshold
    const restaurantSettings = await prisma.restaurant_settings.findUnique({
      where: { restaurant_id: data.restaurant_id },
      select: { 
        overtime_daily_hours: true,
        overtime_weekly_hours: true,
        overtime_double_hours: true,
        overtime_7th_day_rate: true,
        overtime_6th_day_rate: true,
        continuous_start_date: true,
        continuous_length: true
      }
    });

    if (!restaurantSettings) {
      return res.status(400).json({ error: 'Restaurant settings not found' });
    }

    // Calculate overtime rates
    const daily_ot_rate = Number(data.pay_rate) * Number(job.overtime_daily);
    const weekly_ot_rate = Number(data.pay_rate) * Number(job.overtime_weekly);
    const double_ot_rate = Number(data.pay_rate) * Number(job.overtime_double);
    const seventh_day_ot_rate = Number(data.pay_rate) * Number(restaurantSettings.overtime_7th_day_rate || 0);
    const sixth_day_ot_rate = Number(data.pay_rate) * Number(restaurantSettings.overtime_6th_day_rate || 0);
    
    // Get restaurant timezone
    const timeZone = await getRestaurantTimeZone(data.restaurant_id);
    console.log('Restaurant timezone for update:', timeZone);

    // Parse time_in with proper date and timezone
    const timeIn = combineDateAndTime(
      data.time_in.split('T')[0],
      data.time_in.split('T')[1].slice(0, 5)
    );
    
    let timeOut = null;
    if (data.time_out) {
      timeOut = combineDateAndTime(
        data.time_out.split('T')[0],
        data.time_out.split('T')[1].slice(0, 5)
      );
    } else {
      // If no end time, assume an 8-hour shift
      const today = new Date();
      const endOfDay = new Date(today);
      endOfDay.setUTCHours(23, 59, 59, 999);
      timeOut = endOfDay;
    }

    // Check for overlapping time cards, excluding the current time card
    const hasOverlap = await checkOverlappingTimeCards(data.owner_id, timeIn, timeOut, id);
    if (hasOverlap) {
      return res.status(400).json({ 
        error: 'Overlapping time card exists for this employee during the specified time period' 
      });
    }

    // --- Break time validations (backend robust logic) ---
    if (data.time_in && data.time_out) {
      // Always fetch the dynamic time zone for this restaurant
      const timeZone = await getRestaurantTimeZone(data.restaurant_id);
      // Parse shift start and end in the restaurant's time zone
      const shiftStart = DateTime.fromISO(data.time_in, { zone: timeZone });
      const shiftEnd = DateTime.fromISO(data.time_out, { zone: timeZone });

      // Helper to parse break time in the same day as shiftStart
      function parseBreakTime(breakTime: string): DateTime {
        const [hour, minute, second] = breakTime.split(':');
        return DateTime.fromObject({
          year: shiftStart.year,
          month: shiftStart.month,
          day: shiftStart.day,
          hour: Number(hour),
          minute: Number(minute),
          second: Number(second || '0'),
        }, { zone: timeZone });
      }

      // Break 1
      if (data.break1_new_time_in && data.break1_new_time_out) {
        const break1Start = parseBreakTime(data.break1_new_time_in);
        const break1End = parseBreakTime(data.break1_new_time_out);
        if (break1Start < shiftStart) return res.status(400).json({ error: 'Break 1 On cannot be before Clock In.' });
        if (break1End > shiftEnd) return res.status(400).json({ error: 'Break 1 Off cannot be after Clock Out.' });
        if (break1End <= break1Start) return res.status(400).json({ error: 'Break 1 Off must be after Break 1 On.' });
      } else if (data.break1_time_in && data.break1_time_out) {
        const break1Start = parseBreakTime(data.break1_time_in);
        const break1End = parseBreakTime(data.break1_time_out);
        if (break1Start < shiftStart) return res.status(400).json({ error: 'Break 1 On cannot be before Clock In.' });
        if (break1End > shiftEnd) return res.status(400).json({ error: 'Break 1 Off cannot be after Clock Out.' });
        if (break1End <= break1Start) return res.status(400).json({ error: 'Break 1 Off must be after Break 1 On.' });
      }
      // Break 2
      if (data.break2_new_time_in && data.break2_new_time_out) {
        const break2Start = parseBreakTime(data.break2_new_time_in);
        const break2End = parseBreakTime(data.break2_new_time_out);
        if (break2Start < shiftStart) return res.status(400).json({ error: 'Break 2 On cannot be before Clock In.' });
        if (break2End > shiftEnd) return res.status(400).json({ error: 'Break 2 Off cannot be after Clock Out.' });
        if (break2End <= break2Start) return res.status(400).json({ error: 'Break 2 Off must be after Break 2 On.' });
      } else if (data.break2_time_in && data.break2_time_out) {
        const break2Start = parseBreakTime(data.break2_time_in);
        const break2End = parseBreakTime(data.break2_time_out);
        if (break2Start < shiftStart) return res.status(400).json({ error: 'Break 2 On cannot be before Clock In.' });
        if (break2End > shiftEnd) return res.status(400).json({ error: 'Break 2 Off cannot be after Clock Out.' });
        if (break2End <= break2Start) return res.status(400).json({ error: 'Break 2 Off must be after Break 2 On.' });
      }
    }

    // Initialize all pay-related and time variables to 0 to avoid ReferenceError
    let regularTime = 0;
    let breakTime = 0;
    let totalTime = 0;
    let dailyOvertime = 0;
    let weeklyOvertime = 0;
    let doubleOvertime = 0;
    let seventh_day_overtime = 0;
    let sixth_day_overtime = 0;
    let regular_pay = 0;
    let cost = 0;
    let daily_ot_pay = 0;
    let weekly_ot_pay = 0;
    let double_ot_pay = 0;
    let seventh_day_ot_pay = 0;
    let sixth_day_ot_pay = 0;

    if (timeOut) {
      // Calculate total hours worked
      const totalHours = (timeOut.getTime() - timeIn.getTime()) / (1000 * 60 * 60);

      // Calculate break time if breaks exist
      if (data.break1_new_time_in && data.break1_new_time_out) {
        const break1In = combineDateAndTime(data.time_in.split('T')[0], data.break1_new_time_in);
        const break1Out = combineDateAndTime(data.time_in.split('T')[0], data.break1_new_time_out);
        breakTime += (break1Out.getTime() - break1In.getTime()) / (1000 * 60 * 60);
      } else if (data.break1_time_in && data.break1_time_out) {
        const break1In = combineDateAndTime(data.time_in.split('T')[0], data.break1_time_in);
        const break1Out = combineDateAndTime(data.time_in.split('T')[0], data.break1_time_out);
        breakTime += (break1Out.getTime() - break1In.getTime()) / (1000 * 60 * 60);
      }

      if (data.break2_new_time_in && data.break2_new_time_out) {
        const break2In = combineDateAndTime(data.time_in.split('T')[0], data.break2_new_time_in);
        const break2Out = combineDateAndTime(data.time_in.split('T')[0], data.break2_new_time_out);
        breakTime += (break2Out.getTime() - break2In.getTime()) / (1000 * 60 * 60);
      } else if (data.break2_time_in && data.break2_time_out) {
        const break2In = combineDateAndTime(data.time_in.split('T')[0], data.break2_time_in);
        const break2Out = combineDateAndTime(data.time_in.split('T')[0], data.break2_time_out);
        breakTime += (break2Out.getTime() - break2In.getTime()) / (1000 * 60 * 60);
      }

      // Calculate total time after breaks
      totalTime = totalHours - breakTime;

      console.log('Time calculations:', {
        timeIn: timeIn.toISOString(),
        timeOut: timeOut?.toISOString() || null,
        totalHours,
        breakTime,
        totalTime
      });

      // Calculate regular time (non-overtime hours)
      if (restaurantSettings.overtime_daily_hours && Number(restaurantSettings.overtime_daily_hours) > 0) {
        regularTime = Math.min(totalTime, Number(restaurantSettings.overtime_daily_hours));
        dailyOvertime = Math.max(0, totalTime - Number(restaurantSettings.overtime_daily_hours));
        daily_ot_pay = dailyOvertime * daily_ot_rate;
      } else {
        regularTime = totalTime;
      }

      // Calculate regular pay
      const regular_pay = regularTime * Number(data.pay_rate);

      // Calculate double overtime if threshold is set
      if (restaurantSettings.overtime_double_hours && Number(restaurantSettings.overtime_double_hours) > 0) {
        doubleOvertime = Math.max(0, totalTime - Number(restaurantSettings.overtime_double_hours));
        double_ot_pay = doubleOvertime * double_ot_rate;
      }

      // Calculate weekly overtime if threshold is set
      if (restaurantSettings.overtime_weekly_hours && Number(restaurantSettings.overtime_weekly_hours) > 0) {
        // Get the start of the pay period based on continuous_start_date
        const payPeriodStart = restaurantSettings.continuous_start_date ? new Date(restaurantSettings.continuous_start_date) : new Date();
        const payPeriodLength = restaurantSettings.continuous_length || 7;
        
        // Calculate which week in the pay period this time card falls into
        const timeZone = await getRestaurantTimeZone(data.restaurant_id);
        const timeCardDate = new Date(data.time_in);
        // Normalize payPeriodStartDate to midnight in the restaurant's timezone
        const payPeriodStartDate = DateTime.fromJSDate(new Date(payPeriodStart)).setZone(timeZone).startOf('day').toJSDate();
        const timeCardDateStart = DateTime.fromJSDate(timeCardDate).setZone(timeZone).startOf('day').toJSDate();
        const daysSincePayPeriodStart = Math.floor((timeCardDateStart.getTime() - payPeriodStartDate.getTime()) / (24 * 60 * 60 * 1000));
        const weekNumber = Math.floor(daysSincePayPeriodStart / 7);
        // Calculate weekStart and weekEnd at midnight in the restaurant's timezone
        const weekStart = DateTime.fromJSDate(payPeriodStartDate).plus({ days: weekNumber * 7 }).startOf('day').toJSDate();
        const weekEnd = DateTime.fromJSDate(weekStart).plus({ days: 7 }).startOf('day').toJSDate();
        
        console.log('Weekly overtime calculation:', {
          payPeriodStart: payPeriodStart.toISOString(),
          timeCardDate: timeCardDate.toISOString(),
          daysSincePayPeriodStart,
          weekNumber,
          weekStart: weekStart.toISOString(),
          weekEnd: weekEnd.toISOString()
        });
        
        // In the PUT route, fetch only earlier cards in the week and exclude the card being edited
        const weekTimeCards = await prisma.time_cards.findMany({
          where: {
            owner_id: data.owner_id,
            restaurant_id: data.restaurant_id,
            time_in: {
              gte: weekStart,
              lt: timeIn // Only include cards earlier in the week
            },
            deleted: false,
            NOT: {
              time_card_id: BigInt(id) // Exclude the card being edited
            }
          },
          select: {
            total_time: true,
            time_card_id: true,
            time_in: true
          }
        });

        // Calculate total hours worked in the week
        const totalWeekHours = weekTimeCards.reduce((sum, card) => sum + Number(card.total_time), 0) + totalTime;
        
        console.log('Weekly hours calculation:', {
          weekTimeCards: weekTimeCards.map(card => ({
            time_in: card.time_in,
            total_time: card.total_time
          })),
          totalWeekHours,
          overtimeThreshold: Number(restaurantSettings.overtime_weekly_hours)
        });
        
        // Calculate weekly overtime
        weeklyOvertime = Math.max(0, totalWeekHours - Number(restaurantSettings.overtime_weekly_hours));
        weekly_ot_pay = weeklyOvertime * weekly_ot_rate;
        // Count days worked in the week
        const daysWorked = new Set(weekTimeCards.map(card =>
          card.time_in ? new Date(card.time_in).toISOString().split('T')[0] : null
        ).filter(Boolean)).size;
        // If this is the 7th day worked in the week, all hours are at 7th day rate
        if (daysWorked === 7) {
          seventh_day_overtime = totalTime;
          seventh_day_ot_pay = seventh_day_overtime * seventh_day_ot_rate;
        }
        // If this is the 6th day worked in the week, all hours are at 6th day rate
        else if (daysWorked === 6) {
          sixth_day_overtime = totalTime;
          sixth_day_ot_pay = sixth_day_overtime * sixth_day_ot_rate;
        }

        console.log('Sixth/Seventh day overtime calculation:', {
          daysWorked,
          sixth_day_overtime,
          sixth_day_ot_rate,
          sixth_day_ot_pay,
          seventh_day_overtime,
          seventh_day_ot_rate,
          seventh_day_ot_pay
        });
      }

      // Calculate total cost (regular pay + all overtime pay)
      const cost = regular_pay + daily_ot_pay + weekly_ot_pay + double_ot_pay + seventh_day_ot_pay + sixth_day_ot_pay;
      
      // Set overhead to 0 for now
      const overhead = 0;
      
      // Calculate total burdened cost (cost + overhead)
      const total_cost = cost + overhead;

      console.log('Pay calculations:', {
        regularTime,
        regular_pay,
        dailyOvertime,
        daily_ot_pay,
        weeklyOvertime,
        weekly_ot_pay,
        doubleOvertime,
        double_ot_pay,
        seventh_day_overtime,
        seventh_day_ot_pay,
        sixth_day_overtime,
        sixth_day_ot_pay,
        cost,
        overhead,
        total_cost
    });

    // Prepare update data
    const {
      break1_time_in,
      break1_time_out,
      break2_time_in,
      break2_time_out,
      break1_new_time_in,
      break1_new_time_out,
      break2_new_time_in,
      break2_new_time_out,
      ...restData
    } = data;

    // Helper function to convert time string to ISO DateTime format
    const timeToISO = (timeStr: string | null | undefined, dateStr: string): string | null => {
      if (!timeStr) return null;
      return `${dateStr}T${timeStr}:00.000Z`;
    };

    const updateData: any = {
      ...restData,
      time_in: timeIn.toISOString(),
      time_out: timeOut.toISOString(),
      // Convert break times to ISO DateTime format
      break1_time_in: timeToISO(break1_time_in, data.time_in.split('T')[0]),
      break1_time_out: timeToISO(break1_time_out, data.time_in.split('T')[0]),
      break2_time_in: timeToISO(break2_time_in, data.time_in.split('T')[0]),
      break2_time_out: timeToISO(break2_time_out, data.time_in.split('T')[0]),
      break1_new_time_in: timeToISO(break1_new_time_in, data.time_in.split('T')[0]),
      break1_new_time_out: timeToISO(break1_new_time_out, data.time_in.split('T')[0]),
      break2_new_time_in: timeToISO(break2_new_time_in, data.time_in.split('T')[0]),
      break2_new_time_out: timeToISO(break2_new_time_out, data.time_in.split('T')[0]),
      regular_time: regularTime,
      break_time: breakTime,
      total_time: totalTime,
      daily_ot_rate: daily_ot_rate,
      daily_overtime: dailyOvertime,
      daily_ot_pay: daily_ot_pay,
      weekly_ot_rate: weekly_ot_rate,
      weekly_overtime: weeklyOvertime,
      weekly_ot_pay: weekly_ot_pay,
      double_ot_rate: double_ot_rate,
      double_overtime: doubleOvertime,
      double_ot_pay: double_ot_pay,
      seventh_day_ot_rate: seventh_day_ot_rate,
      seventh_day_overtime: seventh_day_overtime,
      seventh_day_ot_pay: seventh_day_ot_pay,
      sixth_day_ot_rate: sixth_day_ot_rate,
      sixth_day_overtime: sixth_day_overtime,
      sixth_day_ot_pay: sixth_day_ot_pay,
      regular_pay: regular_pay,
      cost: cost,
      overhead: overhead,
      total_cost: total_cost,
      edited: true,
    };
    // Only update time_out if a value is provided
    if (data.time_out) {
        updateData.time_out = timeOut.toISOString();
    }
    // Otherwise, do not include time_out in the update (leave as is)

    // Fetch the original time card before updating
    const originalTimeCard = await prisma.time_cards.findUnique({
      where: { time_card_id: BigInt(id) },
    });

    const updatedTimeCard = await prisma.time_cards.update({
      where: { time_card_id: BigInt(id) },
      data: updateData,
    });

    // Convert BigInt to string before sending response
    const responseData = {
      ...updatedTimeCard,
      time_card_id: updatedTimeCard.time_card_id.toString()
    };

    // === LOGGING: Log the edit ===
    try {
      const authReq = req as AuthenticatedRequest;
      let userId: bigint | undefined = undefined;
      const rawId = authReq.user?.id ?? authReq.user?.userId;
      if (rawId && !isNaN(Number(rawId))) {
        userId = BigInt(rawId);
      }
      // Get user email for logging
      const userEmail = (authReq.user as any)?.user_email || (authReq.user as any)?.email || (authReq.user as any)?.email_address || 'UNKNOWN';
      // Define user-editable fields
      const userEditableFields = [
        'time_in', 'time_out',
        'break1_time_in', 'break1_time_out',
        'break2_time_in', 'break2_time_out',
        'break1_new_time_in', 'break1_new_time_out',
        'break2_new_time_in', 'break2_new_time_out',
        'pay_rate', 'jobs_id',
        'adjustment1', 'adjustment2', 'adjustment3', 'adjustment4'
      ];
      // Collect all changed user-editable fields
      const changedFields: Record<string, { old: any, new: any }> = {};
      for (const key of Object.keys(updateData)) {
        if (key === 'edited' || key === 'updated_at') continue;
        if (!userEditableFields.includes(key)) continue;
        const oldValue = (originalTimeCard as any)[key];
        const newValue = (updateData as any)[key];
        if (oldValue === newValue) continue;
        changedFields[key] = { old: oldValue, new: newValue };
      }
      // If there are any changes, log a single row
      if (Object.keys(changedFields).length > 0) {
        // If all changed fields are break fields, use BREAK_EDIT, else TIME_CARD_EDIT
        const breakFields = [
          'break1_time_in', 'break1_time_out', 'break2_time_in', 'break2_time_out',
          'break1_new_time_in', 'break1_new_time_out', 'break2_new_time_in', 'break2_new_time_out'
        ];
        const allBreaks = Object.keys(changedFields).every(f => breakFields.includes(f));
        const actionType = allBreaks ? (Object.keys(changedFields)[0]?.startsWith('break1') ? 'BREAK1_EDIT' : 'BREAK2_EDIT') : 'TIME_CARD_EDIT';
        const actionDetails = {
          fields: changedFields,
          source: userEmail
        };
        // Use the generic logUserAction for all edits
        const ownerId: number = Number(updatedTimeCard.owner_id) || 0;
        await logUserAction(
          BigInt(id),
          updatedTimeCard.restaurant_id,
          ownerId,
          actionType,
          userId || BigInt(0),
          actionDetails,
          getIpAddress(req) || undefined,
          getUserAgent(req) || undefined
        );
      }
    } catch (loggingError) {
      console.error('Logging error during time card edit:', loggingError);
    }

    res.json(responseData);
    }
  } catch (error) {
    console.error('Error updating time card:', error);
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid time card data', details: error.errors });
    } else {
      res.status(500).json({ error: 'Failed to update time card' });
    }
  }
});

// Delete a time card (soft delete)
router.delete('/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    
    const timeCard = await prisma.time_cards.update({
      where: { time_card_id: parseInt(id) },
      data: {
        deleted: true,
        delete_count: {
          increment: 1
        }
      },
    });

    // Convert BigInt to string before sending response
    const responseData = {
      ...timeCard,
      time_card_id: timeCard.time_card_id.toString()
    };

    // === LOGGING: Log the deletion ===
    try {
      const authReq = req as AuthenticatedRequest;
      // Support both id and userId properties
      let userId: bigint | undefined = undefined;
      const rawId = authReq.user?.id ?? authReq.user?.userId;
      if (rawId && !isNaN(Number(rawId))) {
        userId = BigInt(rawId);
      }
      // Extract user email for source field
      const userEmail = (authReq.user as any)?.user_email || (authReq.user as any)?.email || (authReq.user as any)?.email_address || 'UNKNOWN';
      // Debug log
      console.log('Logging time card deletion:', {
        userId,
        reqUser: authReq.user,
        userEmail
      });
      
      // Only log if we have a valid owner_id
      if (timeCard.owner_id) {
        await logTimeCardDeletion(
          timeCard.time_card_id,
          timeCard.restaurant_id,
          timeCard.owner_id,
          userId,
          undefined,
          getIpAddress(req) || undefined,
          getUserAgent(req) || undefined,
          { source: userEmail }
        );
      } else {
        console.warn('Cannot log time card deletion: missing owner_id');
      }
    } catch (loggingError) {
      console.error('Logging error during time card deletion:', loggingError);
    }

    res.json(responseData);
  } catch (error) {
    console.error('Error deleting time card:', error);
    res.status(500).json({ error: 'Failed to delete time card' });
  }
});

// POST /clockout-all/:restaurantId - Clock out all open time cards for a restaurant
router.post('/clockout-all/:restaurantId', authenticateToken, async (req, res) => {
  try {
    const { restaurantId } = req.params;
    const restaurant_id = parseInt(restaurantId);
    if (!restaurant_id) return res.status(400).json({ error: 'Invalid restaurant ID' });

    // Get restaurant settings (automatic_clock_out and time_zone)
    const settings = await prisma.restaurant_settings.findUnique({
      where: { restaurant_id },
      select: { automatic_clock_out: true, time_zone: true }
    });
    if (!settings || !settings.automatic_clock_out) {
      return res.status(400).json({ error: 'Automatic clock out time not set for this restaurant' });
    }
    const timeZone = (settings.time_zone || 'UTC').replace('_', '/');
    const autoClockOutTime = settings.automatic_clock_out; // Date object (time only)

    // Get today's date in the restaurant's timezone
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(now);
    const year = parseInt(parts.find(p => p.type === 'year')?.value || '0');
    const month = parseInt(parts.find(p => p.type === 'month')?.value || '1');
    const day = parseInt(parts.find(p => p.type === 'day')?.value || '1');

    // Compose the clock out Date in the restaurant's timezone
    const autoHour = autoClockOutTime.getHours();
    const autoMinute = autoClockOutTime.getMinutes();
    const autoSecond = autoClockOutTime.getSeconds();
    const localDateString = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T${autoHour.toString().padStart(2, '0')}:${autoMinute.toString().padStart(2, '0')}:${autoSecond.toString().padStart(2, '0')}`;
    // Create a date object in the restaurant's local time zone
    const localDate = new Date(
      new Date(
        new Date().toLocaleString('en-US', { timeZone })
      ).toDateString() + ` ${autoHour.toString().padStart(2, '0')}:${autoMinute.toString().padStart(2, '0')}:${autoSecond.toString().padStart(2, '0')}`
    );
    // Use localDate directly as the UTC value for storage
    const clockOutDate = localDate;

    // Find all open time cards for this restaurant
    const openTimeCards = await prisma.time_cards.findMany({
      where: {
        restaurant_id,
        time_out: null,
        deleted: false
      }
    });

    let updatedCount = 0;
    for (const card of openTimeCards) {
      await prisma.time_cards.update({
        where: { time_card_id: card.time_card_id },
        data: {
          time_out: clockOutDate,
          automatic_clock_out: true,
          edited: true
        }
      });
      updatedCount++;
    }

    // LOGGING for debugging
    console.log('[AutoClockout Debug] Server now:', new Date().toISOString(), 'Server local:', new Date().toLocaleString());
    console.log('[AutoClockout Debug] Restaurant timeZone:', timeZone);
    console.log('[AutoClockout Debug] Date parts:', { year, month, day, autoHour, autoMinute, autoSecond });
    console.log('[AutoClockout Debug] localDateString:', localDateString);
    console.log('[AutoClockout Debug] localDate (toISOString):', localDate.toISOString());
    console.log('[AutoClockout Debug] localDate (toLocaleString, tz):', localDate.toLocaleString('en-US', { timeZone }));
    console.log('[AutoClockout Debug] clockOutDate (toISOString):', clockOutDate.toISOString());
    console.log('[AutoClockout Debug] clockOutDate (toLocaleString, tz):', clockOutDate.toLocaleString('en-US', { timeZone }));

    res.json({ message: `Clocked out ${updatedCount} open time card(s) at ${clockOutDate.toISOString()} (${timeZone})` });
  } catch (error) {
    console.error('Error in clockout-all:', error);
    res.status(500).json({ error: 'Failed to clock out all open time cards' });
  }
});

// Helper to convert BigInt values to strings recursively
function convertBigInts(obj: any): any {
  if (Array.isArray(obj)) return obj.map(convertBigInts);
  if (obj && typeof obj === 'object') {
    const newObj: any = {};
    for (const key in obj) {
      const value = obj[key];
      newObj[key] = typeof value === 'bigint' ? value.toString() : convertBigInts(value);
    }
    return newObj;
  }
  return obj;
}

// Add this function after the existing helper functions and before the routes
async function checkGracePeriodApproval(
  employeeId: number,
  jobId: number,
  punchTime: Date,
  isPunchIn: boolean,
  restaurantId: number
): Promise<{ requiresApproval: boolean; reason: string; gracePeriodMinutes: number }> {
  try {
    // Get employee details to check if they have admin privileges
    const employee = await prisma.employees.findUnique({
      where: { employee_id: employeeId },
      select: { 
        employee_id: true,
        job1: true, job2: true, job3: true, job4: true, job5: true, job6: true,
        pay_rate1: true, pay_rate2: true, pay_rate3: true, pay_rate4: true, pay_rate5: true, pay_rate6: true
      }
    });

    if (!employee) {
      return { requiresApproval: false, reason: '', gracePeriodMinutes: 0 };
    }

    // Get job details including grace periods
    const job = await prisma.jobs.findUnique({
      where: { jobs_id: jobId },
      select: {
        grace_periods_early_in: true,
        grace_periods_early_out: true,
        grace_periods_late_in: true,
        grace_periods_late_out: true,
        is_admin: true
      }
    });

    if (!job) {
      return { requiresApproval: false, reason: '', gracePeriodMinutes: 0 };
    }

    // Check if employee has admin privileges for this job
    let hasAdminPrivileges = false;
    for (let i = 1; i <= 6; i++) {
      const jobKey = `job${i}` as keyof typeof employee;
      if (employee[jobKey] === jobId && job.is_admin) {
        hasAdminPrivileges = true;
        break;
      }
    }

    // If employee has admin privileges, no approval needed
    if (hasAdminPrivileges) {
      return { requiresApproval: false, reason: '', gracePeriodMinutes: 0 };
    }

    // Get restaurant settings for timezone
    const settings = await prisma.restaurant_settings.findUnique({
      where: { restaurant_id: restaurantId },
      select: { time_zone: true }
    });

    const timeZone = (settings?.time_zone || 'UTC').replace('_', '/');
    const punchTimeTz = DateTime.fromJSDate(punchTime).setZone(timeZone);
    
    // Get the scheduled time for this employee (assuming 9 AM start for now)
    // In a real system, you'd get this from a schedule table
    const scheduledTime = punchTimeTz.set({ hour: 9, minute: 0, second: 0, millisecond: 0 });
    
    let gracePeriodMinutes = 0;
    let reason = '';

    if (isPunchIn) {
      // Check early punch in
      if (punchTimeTz < scheduledTime) {
        const earlyMinutes = scheduledTime.diff(punchTimeTz, 'minutes').minutes;
        if (earlyMinutes <= (job.grace_periods_early_in || 0)) {
          gracePeriodMinutes = earlyMinutes;
          reason = `Early punch in (${earlyMinutes.toFixed(0)} minutes early)`;
        }
      }
      // Check late punch in
      else if (punchTimeTz > scheduledTime) {
        const lateMinutes = punchTimeTz.diff(scheduledTime, 'minutes').minutes;
        if (lateMinutes <= (job.grace_periods_late_in || 0)) {
          gracePeriodMinutes = lateMinutes;
          reason = `Late punch in (${lateMinutes.toFixed(0)} minutes late)`;
        }
      }
    } else {
      // Check early punch out
      if (punchTimeTz < scheduledTime.plus({ hours: 8 })) { // Assuming 8-hour shift
        const earlyMinutes = scheduledTime.plus({ hours: 8 }).diff(punchTimeTz, 'minutes').minutes;
        if (earlyMinutes <= (job.grace_periods_early_out || 0)) {
          gracePeriodMinutes = earlyMinutes;
          reason = `Early punch out (${earlyMinutes.toFixed(0)} minutes early)`;
        }
      }
      // Check late punch out
      else if (punchTimeTz > scheduledTime.plus({ hours: 8 })) {
        const lateMinutes = punchTimeTz.diff(scheduledTime.plus({ hours: 8 }), 'minutes').minutes;
        if (lateMinutes <= (job.grace_periods_late_out || 0)) {
          gracePeriodMinutes = lateMinutes;
          reason = `Late punch out (${lateMinutes.toFixed(0)} minutes late)`;
        }
      }
    }

    const requiresApproval = gracePeriodMinutes > 0;
    
    return {
      requiresApproval,
      reason: requiresApproval ? reason : '',
      gracePeriodMinutes: Math.round(gracePeriodMinutes)
    };

  } catch (error) {
    console.error('Error checking grace period approval:', error);
    return { requiresApproval: false, reason: '', gracePeriodMinutes: 0 };
  }
}

// Punch In/Out by PIN
router.post('/punch', async (req, res) => {
  try {
    const { pin, restaurant_id, jobs_id, managerApproved } = req.body;
    if (!pin || !restaurant_id) {
      return res.status(400).json({ error: 'PIN and restaurant_id are required' });
    }
    // Find employee by PIN and restaurant
    const employee = await prisma.employees.findFirst({
      where: {
        access_code: pin,
        restaurant_id: Number(restaurant_id),
        status: 'Active',
      },
    });
    if (!employee) {
      return res.status(404).json({ error: 'Invalid PIN or employee not found' });
    }
    // Check if employee is already clocked in (open time card)
    const openTimeCard = await prisma.time_cards.findFirst({
      where: {
        owner_id: employee.employee_id,
        restaurant_id: Number(restaurant_id),
        time_out: null,
        deleted: false,
      },
      orderBy: { time_in: 'desc' },
    });
    if (!openTimeCard) {
      // --- PUNCH IN ---
      // 1. Find the job and pay rate for the selected job
      let jobId = jobs_id ? Number(jobs_id) : null;
      let payRate = null;
      let hasJob = false;
      for (let i = 1; i <= 6; i++) {
        const jobKey = `job${i}` as keyof typeof employee;
        const payRateKey = `pay_rate${i}` as keyof typeof employee;
        if (employee[jobKey] && Number(employee[jobKey]) === jobId) {
          payRate = Number(employee[payRateKey]);
          hasJob = true;
          break;
        }
      }
      if (!jobId || !payRate || !hasJob) {
        return res.status(400).json({ error: 'You must select a valid job assigned to this employee to clock in.' });
      }

      // Check if grace period approval is required
      const gracePeriodCheck = await checkGracePeriodApproval(
        employee.employee_id,
        jobId,
        new Date(),
        true, // isPunchIn
        Number(restaurant_id)
      );

      if (gracePeriodCheck.requiresApproval && !managerApproved) {
        return res.status(403).json({ 
          error: 'Manager approval required',
          requiresApproval: true,
          reason: gracePeriodCheck.reason,
          gracePeriodMinutes: gracePeriodCheck.gracePeriodMinutes,
          message: `This punch requires manager approval: ${gracePeriodCheck.reason}`
        });
      }

      // 2. Build the full time card data object (all fields, as in POST /timecards)
      // Use the provided time_in from the frontend if present, otherwise use server time
      let isoNow = req.body.time_in;
      if (!isoNow) {
        isoNow = new Date().toISOString();
      }
      // Default all break and adjustment fields to null/0
      const timeCardData = {
        restaurant_id: Number(restaurant_id),
        owner_id: employee.employee_id,
        jobs_id: jobId,
        pay_rate: payRate,
        time_in: isoNow,
        time_out: null,
        break1_time_in: null,
        break1_time_out: null,
        break2_time_in: null,
        break2_time_out: null,
        adjustment1: 0,
        adjustment2: 0,
        adjustment3: 0,
        adjustment4: 0,
        break1_new_time_in: null,
        break1_new_time_out: null,
        break2_new_time_in: null,
        break2_new_time_out: null,
      };
      // Use the same calculation/validation logic as POST /timecards
      // Get job details to calculate overtime rates
      const job = await prisma.jobs.findUnique({
        where: { jobs_id: jobId },
        select: {
          overtime_daily: true,
          overtime_weekly: true,
          overtime_double: true
        }
      });
      if (!job) {
        return res.status(400).json({ error: 'Invalid job ID' });
      }
      // Get restaurant settings for overtime threshold
      const restaurantSettings = await prisma.restaurant_settings.findUnique({
        where: { restaurant_id: Number(restaurant_id) },
        select: {
          overtime_daily_hours: true,
          overtime_weekly_hours: true,
          overtime_double_hours: true,
          overtime_7th_day_rate: true,
          overtime_6th_day_rate: true,
          continuous_start_date: true,
          continuous_length: true
        }
      });
      if (!restaurantSettings) {
        return res.status(400).json({ error: 'Restaurant settings not found' });
      }
      // Calculate overtime rates
      const daily_ot_rate = Number(payRate) * Number(job.overtime_daily);
      const weekly_ot_rate = Number(payRate) * Number(job.overtime_weekly);
      const double_ot_rate = Number(payRate) * Number(job.overtime_double);
      const seventh_day_ot_rate = Number(payRate) * Number(restaurantSettings.overtime_7th_day_rate || 0);
      const sixth_day_ot_rate = Number(payRate) * Number(restaurantSettings.overtime_6th_day_rate || 0);
      // Get restaurant timezone
      const timeZone = await getRestaurantTimeZone(Number(restaurant_id));
      // Parse time_in
      const timeInDate = isoNow.split('T')[0];
      const timeInTime = isoNow.split('T')[1].slice(0, 5);
      const timeIn = combineDateAndTime(timeInDate, timeInTime);
      // No time_out yet (clock in only)
      const timeOut = null;
      // Check for overlapping time cards
      const hasOverlap = await checkOverlappingTimeCards(employee.employee_id, timeIn, timeOut);
      if (hasOverlap) {
        return res.status(400).json({ error: 'Overlapping time card exists for this employee during the specified time period' });
      }
      // All calculations for regular/overtime/double/etc. are 0 at punch in
      const regularTime = 0;
      const breakTime = 0;
      const totalTime = 0;
      const dailyOvertime = 0;
      const daily_ot_pay = 0;
      const weeklyOvertime = 0;
      const weekly_ot_pay = 0;
      const doubleOvertime = 0;
      const double_ot_pay = 0;
      const seventh_day_overtime = 0;
      const seventh_day_ot_pay = 0;
      const sixth_day_overtime = 0;
      const sixth_day_ot_pay = 0;
      const cost = 0;
      const overhead = 0;
      const total_cost = 0;
      // Save the time card (all fields, as in POST /timecards)
      const newCard = await prisma.time_cards.create({
        data: {
          ...timeCardData,
          time_in: timeIn.toISOString(),
          pay_rate: payRate,
          jobs_id: jobId,
          owner_id: employee.employee_id,
          restaurant_id: Number(restaurant_id),
          regular_time: regularTime,
          break_time: breakTime,
          total_time: totalTime,
          daily_ot_rate: daily_ot_rate,
          daily_overtime: dailyOvertime,
          daily_ot_pay: daily_ot_pay,
          weekly_ot_rate: weekly_ot_rate,
          weekly_overtime: weeklyOvertime,
          weekly_ot_pay: weekly_ot_pay,
          double_ot_rate: double_ot_rate,
          double_overtime: doubleOvertime,
          double_ot_pay: double_ot_pay,
          seventh_day_ot_rate: seventh_day_ot_rate,
          seventh_day_overtime: seventh_day_overtime,
          seventh_day_ot_pay: seventh_day_ot_pay,
          sixth_day_ot_rate: sixth_day_ot_rate,
          sixth_day_overtime: sixth_day_overtime,
          sixth_day_ot_pay: sixth_day_ot_pay,
          regular_pay: 0,
          cost: cost,
          overhead: overhead,
          total_cost: total_cost,
          deleted: false,
          delete_count: 0,
          added: true,
          edited: false,
        },
      });
      // Ensure time_in and time_out are ISO strings in the response
      const safeTimeCard = {
        ...convertBigInts(newCard),
        time_in: newCard.time_in instanceof Date ? newCard.time_in.toISOString() : newCard.time_in,
        time_out: newCard.time_out instanceof Date ? newCard.time_out.toISOString() : newCard.time_out,
      };

      // Log the clock in action
      try {
        await logTimeCardCreation(
          newCard.time_card_id,
          Number(restaurant_id),
          employee.employee_id,
          true, // isEmployeeAction
          undefined, // userId (not applicable for employee actions)
          getIpAddress(req) || undefined,
          getUserAgent(req) || undefined
        );

        await logClockIn(
          newCard.time_card_id,
          Number(restaurant_id),
          employee.employee_id,
          true, // isEmployeeAction
          undefined, // userId (not applicable for employee actions)
          getIpAddress(req) || undefined,
          getUserAgent(req) || undefined,
          {
            job_id: jobId,
            pay_rate: payRate,
            clock_in_time: timeIn.toISOString()
          }
        );
      } catch (loggingError) {
        console.error('Logging error during clock in:', loggingError);
        // Don't fail the request if logging fails
      }

      return res.json({ status: 'clocked_in', message: 'Clock in successful', employee: convertBigInts(employee), time_card: safeTimeCard });
    } else {
      // --- PUNCH OUT ---
      // Use the time_out value from the frontend if provided, otherwise use server time
      let isoOut = req.body.time_out;
      if (!isoOut) {
        isoOut = new Date().toISOString();
      }
      const timeOutDate = isoOut.split('T')[0];
      const timeOutTime = isoOut.split('T')[1].slice(0, 5);
      const timeOut = combineDateAndTime(timeOutDate, timeOutTime);
      // Get restaurant settings for overtime threshold
      const restaurantSettings = await prisma.restaurant_settings.findUnique({
        where: { restaurant_id: Number(restaurant_id) },
        select: {
          overtime_daily_hours: true,
          overtime_weekly_hours: true,
          overtime_double_hours: true,
          overtime_7th_day_rate: true,
          overtime_6th_day_rate: true,
          continuous_start_date: true,
          continuous_length: true
        }
      });
      if (!restaurantSettings) {
        return res.status(400).json({ error: 'Restaurant settings not found' });
      }
      // Get job details
      const job = await prisma.jobs.findUnique({
        where: { jobs_id: Number(openTimeCard.jobs_id) },
        select: {
          overtime_daily: true,
          overtime_weekly: true,
          overtime_double: true
        }
      });
      if (!job) {
        return res.status(400).json({ error: 'Invalid job ID' });
      }

      // Check if grace period approval is required for punch out
      const gracePeriodCheck = await checkGracePeriodApproval(
        employee.employee_id,
        Number(openTimeCard.jobs_id),
        timeOut,
        false, // isPunchIn = false for punch out
        Number(restaurant_id)
      );

      if (gracePeriodCheck.requiresApproval && !managerApproved) {
        return res.status(403).json({ 
          error: 'Manager approval required',
          requiresApproval: true,
          reason: gracePeriodCheck.reason,
          gracePeriodMinutes: gracePeriodCheck.gracePeriodMinutes,
          message: `This punch requires manager approval: ${gracePeriodCheck.reason}`
        });
      }

      // Get restaurant timezone
      const timeZone = await getRestaurantTimeZone(Number(restaurant_id));
      // Parse time_in
      if (!openTimeCard.time_in) {
        return res.status(400).json({ error: 'Open time card is missing time_in' });
      }
      const timeIn = new Date(openTimeCard.time_in);
      // Copy calculation and field logic from main PUT route
      // Calculate total hours worked
      const totalHours = (timeOut.getTime() - timeIn.getTime()) / (1000 * 60 * 60);
      // Calculate break time if breaks exist
      let breakTime = 0;
      if (openTimeCard.break1_new_time_in && openTimeCard.break1_new_time_out) {
        const break1In = new Date(openTimeCard.break1_new_time_in);
        const break1Out = new Date(openTimeCard.break1_new_time_out);
        breakTime += (break1Out.getTime() - break1In.getTime()) / (1000 * 60 * 60);
      } else if (openTimeCard.break1_time_in && openTimeCard.break1_time_out) {
        const break1In = new Date(openTimeCard.break1_time_in);
        const break1Out = new Date(openTimeCard.break1_time_out);
        breakTime += (break1Out.getTime() - break1In.getTime()) / (1000 * 60 * 60);
      }
      if (openTimeCard.break2_new_time_in && openTimeCard.break2_new_time_out) {
        const break2In = new Date(openTimeCard.break2_new_time_in);
        const break2Out = new Date(openTimeCard.break2_new_time_out);
        breakTime += (break2Out.getTime() - break2In.getTime()) / (1000 * 60 * 60);
      } else if (openTimeCard.break2_time_in && openTimeCard.break2_time_out) {
        const break2In = new Date(openTimeCard.break2_time_in);
        const break2Out = new Date(openTimeCard.break2_time_out);
        breakTime += (break2Out.getTime() - break2In.getTime()) / (1000 * 60 * 60);
      }
      // Calculate total time after breaks
      const totalTime = totalHours - breakTime;
      // Calculate overtime rates
      const daily_ot_rate = Number(openTimeCard.pay_rate) * Number(job.overtime_daily);
      const weekly_ot_rate = Number(openTimeCard.pay_rate) * Number(job.overtime_weekly);
      const double_ot_rate = Number(openTimeCard.pay_rate) * Number(job.overtime_double);
      const seventh_day_ot_rate = Number(openTimeCard.pay_rate) * Number(restaurantSettings.overtime_7th_day_rate || 0);
      const sixth_day_ot_rate = Number(openTimeCard.pay_rate) * Number(restaurantSettings.overtime_6th_day_rate || 0);
      // Calculate regular time (non-overtime hours)
      let regularTime = 0;
      let dailyOvertime = 0;
      if (restaurantSettings.overtime_daily_hours && Number(restaurantSettings.overtime_daily_hours) > 0) {
        regularTime = Math.min(totalTime, Number(restaurantSettings.overtime_daily_hours));
        dailyOvertime = Math.max(0, totalTime - Number(restaurantSettings.overtime_daily_hours));
      } else {
        regularTime = totalTime;
      }
      // Calculate regular pay
      const regular_pay = regularTime * Number(openTimeCard.pay_rate);
      // Calculate double overtime if threshold is set
      let doubleOvertime = 0;
      let double_ot_pay = 0;
      if (restaurantSettings.overtime_double_hours && Number(restaurantSettings.overtime_double_hours) > 0) {
        doubleOvertime = Math.max(0, totalTime - Number(restaurantSettings.overtime_double_hours));
        double_ot_pay = doubleOvertime * double_ot_rate;
      }
      // Calculate weekly overtime if threshold is set
      let weeklyOvertime = 0;
      let weekly_ot_pay = 0;
      let seventh_day_overtime = 0;
      let seventh_day_ot_pay = 0;
      let sixth_day_overtime = 0;
      let sixth_day_ot_pay = 0;
      if (restaurantSettings.overtime_weekly_hours && Number(restaurantSettings.overtime_weekly_hours) > 0) {
        // Get the start of the pay period based on continuous_start_date
        const payPeriodStart = restaurantSettings.continuous_start_date ? new Date(restaurantSettings.continuous_start_date) : new Date();
        const payPeriodLength = restaurantSettings.continuous_length || 7;
        
        // Calculate which week in the pay period this time card falls into
        const timeZone = await getRestaurantTimeZone(restaurant_id);
        const timeCardDate = new Date(timeIn);
        // Normalize payPeriodStartDate to midnight in the restaurant's timezone
        const payPeriodStartDate = DateTime.fromJSDate(new Date(payPeriodStart)).setZone(timeZone).startOf('day').toJSDate();
        const timeCardDateStart = DateTime.fromJSDate(timeCardDate).setZone(timeZone).startOf('day').toJSDate();
        const daysSincePayPeriodStart = Math.floor((timeCardDateStart.getTime() - payPeriodStartDate.getTime()) / (24 * 60 * 60 * 1000));
        const weekNumber = Math.floor(daysSincePayPeriodStart / 7);
        // Calculate weekStart and weekEnd at midnight in the restaurant's timezone
        const weekStart = DateTime.fromJSDate(payPeriodStartDate).plus({ days: weekNumber * 7 }).startOf('day').toJSDate();
        const weekEnd = DateTime.fromJSDate(weekStart).plus({ days: 7 }).startOf('day').toJSDate();
        
        console.log('Weekly overtime calculation:', {
          payPeriodStart: payPeriodStart.toISOString(),
          timeCardDate: timeCardDate.toISOString(),
          daysSincePayPeriodStart,
          weekNumber,
          weekStart: weekStart.toISOString(),
          weekEnd: weekEnd.toISOString()
        });
        
        // Find all time cards for this employee in the specific week
        const weekTimeCards = await prisma.time_cards.findMany({
          where: {
            owner_id: openTimeCard.owner_id,
            restaurant_id: openTimeCard.restaurant_id,
            time_in: {
              gte: weekStart,
              lte: weekEnd
            },
            deleted: false
          },
          select: {
            total_time: true,
            time_card_id: true,
            time_in: true
          }
        });

        // Calculate total hours worked in the week
        const totalWeekHours = weekTimeCards.reduce((sum, card) => sum + Number(card.total_time), 0) + totalTime;
        
        console.log('Weekly hours calculation:', {
          weekTimeCards: weekTimeCards.map(card => ({
            time_in: card.time_in,
            total_time: card.total_time
          })),
          totalWeekHours,
          overtimeThreshold: Number(restaurantSettings.overtime_weekly_hours)
        });
        
        // Calculate weekly overtime
        weeklyOvertime = Math.max(0, totalWeekHours - Number(restaurantSettings.overtime_weekly_hours));
        weekly_ot_pay = weeklyOvertime * weekly_ot_rate;
        // Count days worked in the week
        const daysWorked = new Set(weekTimeCards.map(card =>
          card.time_in ? new Date(card.time_in).toISOString().split('T')[0] : null
        ).filter(Boolean)).size;
        // If this is the 7th day worked in the week, all hours are at 7th day rate
        if (daysWorked === 7) {
          seventh_day_overtime = totalTime;
          seventh_day_ot_pay = seventh_day_overtime * seventh_day_ot_rate;
        }
        // If this is the 6th day worked in the week, all hours are at 6th day rate
        else if (daysWorked === 6) {
          sixth_day_overtime = totalTime;
          sixth_day_ot_pay = sixth_day_overtime * sixth_day_ot_rate;
        }

        console.log('Sixth/Seventh day overtime calculation:', {
          daysWorked,
          sixth_day_overtime,
          sixth_day_ot_rate,
          sixth_day_ot_pay,
          seventh_day_overtime,
          seventh_day_ot_rate,
          seventh_day_ot_pay
        });
      }
      // Calculate total cost (regular pay + all overtime pay)
      const daily_ot_pay = dailyOvertime * daily_ot_rate;
      const cost = regular_pay + daily_ot_pay + weekly_ot_pay + double_ot_pay + seventh_day_ot_pay + sixth_day_ot_pay;
      const overhead = 0;
      const total_cost = cost + overhead;
      // Update the open time card with all fields
      const updatedCard = await prisma.time_cards.update({
        where: { time_card_id: openTimeCard.time_card_id },
        data: {
          time_out: timeOut,
          break1_time_in: openTimeCard.break1_time_in,
          break1_time_out: openTimeCard.break1_time_out,
          break2_time_in: openTimeCard.break2_time_in,
          break2_time_out: openTimeCard.break2_time_out,
          break1_new_time_in: openTimeCard.break1_new_time_in,
          break1_new_time_out: openTimeCard.break1_new_time_out,
          break2_new_time_in: openTimeCard.break2_new_time_in,
          break2_new_time_out: openTimeCard.break2_new_time_out,
          adjustment1: openTimeCard.adjustment1,
          adjustment2: openTimeCard.adjustment2,
          adjustment3: openTimeCard.adjustment3,
          adjustment4: openTimeCard.adjustment4,
          regular_time: regularTime,
          break_time: breakTime,
          total_time: totalTime,
          daily_ot_rate: daily_ot_rate,
          daily_overtime: dailyOvertime,
          daily_ot_pay: daily_ot_pay,
          weekly_ot_rate: weekly_ot_rate,
          weekly_overtime: weeklyOvertime,
          weekly_ot_pay: weekly_ot_pay,
          double_ot_rate: double_ot_rate,
          double_overtime: doubleOvertime,
          double_ot_pay: double_ot_pay,
          seventh_day_ot_rate: seventh_day_ot_rate,
          seventh_day_overtime: seventh_day_overtime,
          seventh_day_ot_pay: seventh_day_ot_pay,
          sixth_day_ot_rate: sixth_day_ot_rate,
          sixth_day_overtime: sixth_day_overtime,
          sixth_day_ot_pay: sixth_day_ot_pay,
          regular_pay: regular_pay,
          cost: cost,
          overhead: overhead,
          total_cost: total_cost,
          edited: true,
        },
      });

      // Log the clock out action
      try {
        await logClockOut(
          updatedCard.time_card_id,
          Number(restaurant_id),
          employee.employee_id,
          true, // isEmployeeAction
          undefined, // userId (not applicable for employee actions)
          getIpAddress(req) || undefined,
          getUserAgent(req) || undefined,
          {
            clock_out_time: timeOut.toISOString(),
            total_hours: totalTime,
            regular_hours: regularTime,
            overtime_hours: dailyOvertime + weeklyOvertime + doubleOvertime,
            total_pay: cost
          }
        );
      } catch (loggingError) {
        console.error('Logging error during clock out:', loggingError);
        // Don't fail the request if logging fails
      }

      return res.json({ status: 'clocked_out', message: 'Clock out successful', employee: convertBigInts(employee), time_card: convertBigInts(updatedCard) });
    }
  } catch (error) {
    console.error('Error in punch endpoint:', error);
    res.status(500).json({ error: 'Failed to punch in/out' });
  }
});

// Fetch employee and their assigned jobs by PIN (for punch in job selection)
router.post('/by-pin', async (req, res) => {
  try {
    const { pin, restaurant_id } = req.body;
    if (!pin || !restaurant_id) {
      return res.status(400).json({ error: 'PIN and restaurant_id are required' });
    }
    // Find employee by PIN and restaurant
    const employee = await prisma.employees.findFirst({
      where: {
        access_code: pin,
        restaurant_id: Number(restaurant_id),
        status: 'Active',
      },
    });
    if (!employee) {
      return res.status(404).json({ error: 'Invalid PIN or employee not found' });
    }
    // Gather assigned jobs (job1-job6)
    const jobIds = [];
    for (let i = 1; i <= 6; i++) {
      const jobKey = `job${i}` as keyof typeof employee;
      if (employee[jobKey]) {
        jobIds.push(Number(employee[jobKey]));
      }
    }
    if (jobIds.length === 0) {
      return res.status(400).json({ error: 'No jobs assigned to this employee.' });
    }
    // Fetch job names
    const jobs = await prisma.jobs.findMany({
      where: { jobs_id: { in: jobIds } },
      select: { jobs_id: true, name: true },
    });
    // Check if employee is clocked in (has open time card)
    const openTimeCard = await prisma.time_cards.findFirst({
      where: {
        owner_id: employee.employee_id,
        restaurant_id: Number(restaurant_id),
        time_out: null,
        deleted: false,
      },
    });
    const clocked_in = !!openTimeCard;
    // Return employee_id, jobs, and clocked_in
    const jobsOrdered = jobIds.map(jid => jobs.find(j => j.jobs_id === jid)).filter(Boolean);
    res.json({ employee_id: employee.employee_id, jobs: jobsOrdered, clocked_in });
  } catch (error) {
    console.error('Error in /by-pin:', error);
    res.status(500).json({ error: 'Failed to fetch employee jobs by PIN' });
  }
});

// Add after /punch and /by-pin endpoints
router.post('/break', async (req, res) => {
  try {
    const { pin, restaurant_id, action } = req.body;
    if (!pin || !restaurant_id || !['on', 'off'].includes(action)) {
      return res.status(400).json({ error: 'PIN, restaurant_id, and valid action are required' });
    }
    // Find employee by PIN and restaurant
    const employee = await prisma.employees.findFirst({
      where: {
        access_code: pin,
        restaurant_id: Number(restaurant_id),
        status: 'Active',
      },
    });
    if (!employee) {
      return res.status(404).json({ error: 'Invalid PIN or employee not found' });
    }
    // Find open time card
    const openTimeCard = await prisma.time_cards.findFirst({
      where: {
        owner_id: employee.employee_id,
        restaurant_id: Number(restaurant_id),
        time_out: null,
        deleted: false,
      },
    });
    if (!openTimeCard) {
      return res.status(400).json({ error: 'No open time card found for this employee.' });
    }
    // Get restaurant timezone
    const settings = await prisma.restaurant_settings.findUnique({
      where: { restaurant_id: Number(restaurant_id) },
      select: { time_zone: true },
    });
    const timeZone = (settings?.time_zone || 'UTC').replace('_', '/');
    const nowTz = DateTime.now().setZone(timeZone);
    const breakIso = `1970-01-01T${nowTz.toFormat('HH:mm:00')}.000Z`;
    // Determine which break field to set
    let updateData: any = {};
    let fieldSet = '';
    if (action === 'on') {
      if (!openTimeCard.break1_time_in) {
        updateData.break1_time_in = breakIso;
        fieldSet = 'break1_time_in';
      } else if (openTimeCard.break1_time_in && !openTimeCard.break1_time_out) {
        return res.status(400).json({ error: 'You must end Break 1 before starting another break.' });
      } else if (!openTimeCard.break2_time_in) {
        updateData.break2_time_in = breakIso;
        fieldSet = 'break2_time_in';
      } else if (openTimeCard.break2_time_in && !openTimeCard.break2_time_out) {
        return res.status(400).json({ error: 'You must end Break 2 before starting another break.' });
      } else {
        return res.status(400).json({ error: 'All break slots are used.' });
      }
    } else if (action === 'off') {
      if (openTimeCard.break1_time_in && !openTimeCard.break1_time_out) {
        updateData.break1_time_out = breakIso;
        fieldSet = 'break1_time_out';
      } else if (openTimeCard.break2_time_in && !openTimeCard.break2_time_out) {
        updateData.break2_time_out = breakIso;
        fieldSet = 'break2_time_out';
      } else {
        return res.status(400).json({ error: 'No break in progress to end.' });
      }
    }
    // Update the time card
    const updated = await prisma.time_cards.update({
      where: { time_card_id: openTimeCard.time_card_id },
      data: updateData,
    });

    // Log the break operation
    try {
      const breakNumber = fieldSet.includes('break1') ? 1 : 2;
      const operation = action === 'on' ? 'START' : 'END';
      
      await logBreakOperation(
        openTimeCard.time_card_id,
        Number(restaurant_id),
        employee.employee_id,
        breakNumber,
        operation,
        true, // isEmployeeAction
        undefined, // userId (not applicable for employee actions)
        getIpAddress(req) || undefined,
        getUserAgent(req) || undefined,
        {
          break_time: nowTz.toFormat('HH:mm:ss'),
          field_updated: fieldSet
        }
      );
    } catch (loggingError) {
      console.error('Logging error during break operation:', loggingError);
      // Don't fail the request if logging fails
    }

    res.json({ 
      success: true, 
      field: fieldSet, 
      employee: convertBigInts(employee),
      break_state: {
      break1_time_in: updated.break1_time_in,
      break1_time_out: updated.break1_time_out,
      break2_time_in: updated.break2_time_in,
      break2_time_out: updated.break2_time_out,
      }
    });
  } catch (error) {
    console.error('Error in /break endpoint:', error);
    res.status(500).json({ error: 'Failed to punch break in/out' });
  }
});

// Add after /by-pin and before /break endpoints
router.post('/open-card', async (req, res) => {
  try {
    const { pin, restaurant_id } = req.body;
    if (!pin || !restaurant_id) {
      return res.status(400).json({ error: 'PIN and restaurant_id are required' });
    }
    // Find employee by PIN and restaurant
    const employee = await prisma.employees.findFirst({
      where: {
        access_code: pin,
        restaurant_id: Number(restaurant_id),
        status: 'Active',
      },
    });
    if (!employee) {
      return res.status(404).json({ error: 'Invalid PIN or employee not found' });
    }
    // Find open time card
    const openTimeCard = await prisma.time_cards.findFirst({
      where: {
        owner_id: employee.employee_id,
        restaurant_id: Number(restaurant_id),
        time_out: null,
        deleted: false,
      },
      select: {
        time_card_id: true,
        break1_time_in: true,
        break1_time_out: true,
        break2_time_in: true,
        break2_time_out: true,
        time_in: true,
        jobs_id: true,
        pay_rate: true,
      },
    });
    if (!openTimeCard) {
      return res.status(404).json({ error: 'No open time card found for this employee.' });
    }
    res.json(convertBigInts(openTimeCard));
  } catch (error) {
    console.error('Error in /open-card:', error);
    res.status(500).json({ error: 'Failed to fetch open time card' });
  }
});

router.get('/overtime/:restaurantId', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { restaurantId } = req.params;
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'Start date and end date are required' });
    }

    const start = new Date(startDate as string);
    const end = new Date(endDate as string);

    // Get restaurant settings for overtime threshold
    const restaurantSettings = await prisma.restaurant_settings.findUnique({
      where: { restaurant_id: Number(restaurantId) },
      select: { 
        overtime_daily_hours: true,
        overtime_weekly_hours: true,
        overtime_double_hours: true,
        overtime_7th_day_rate: true,
        overtime_6th_day_rate: true,
        continuous_start_date: true,
        continuous_length: true
      }
    });

    if (!restaurantSettings) {
      return res.status(400).json({ error: 'Restaurant settings not found' });
}

    // Get all time cards for the date range
    const timeCards = await prisma.time_cards.findMany({
      where: {
        restaurant_id: Number(restaurantId),
        time_in: {
          gte: start,
          lte: end
        },
        deleted: false
      },
      include: {
        jobs: true,
        employees: true
      }
    });

    // Calculate overtime for each time card
    const overtimeData = timeCards.map(card => {
      const totalHours = Number(card.total_time);
      let dailyOvertime = 0;
      let weeklyOvertime = 0;
      let doubleOvertime = 0;
      let seventhDayOvertime = 0;
      let sixthDayOvertime = 0;

      // Calculate daily overtime
      if (restaurantSettings.overtime_daily_hours && Number(restaurantSettings.overtime_daily_hours) > 0) {
        dailyOvertime = Math.max(0, totalHours - Number(restaurantSettings.overtime_daily_hours));
      }

      // Calculate weekly overtime
      if (restaurantSettings.overtime_weekly_hours && Number(restaurantSettings.overtime_weekly_hours) > 0) {
        weeklyOvertime = Math.max(0, totalHours - Number(restaurantSettings.overtime_weekly_hours));
      }

      // Calculate double overtime
      if (restaurantSettings.overtime_double_hours && Number(restaurantSettings.overtime_double_hours) > 0) {
        doubleOvertime = Math.max(0, totalHours - Number(restaurantSettings.overtime_double_hours));
      }

      // Calculate overtime pay
      const dailyOvertimePay = dailyOvertime * Number(card.daily_ot_rate);
      const weeklyOvertimePay = weeklyOvertime * Number(card.weekly_ot_rate);
      const doubleOvertimePay = doubleOvertime * Number(card.double_ot_rate);
      const seventhDayOvertimePay = seventhDayOvertime * Number(card.seventh_day_ot_rate);
      const sixthDayOvertimePay = sixthDayOvertime * Number(card.sixth_day_ot_rate);

      return {
        time_card_id: card.time_card_id.toString(),
        employee_name: card.employees ? `${card.employees.first_name} ${card.employees.last_name}` : '',
        job_title: card.jobs?.name ?? '',
        date: card.time_in,
        total_hours: totalHours,
        regular_hours: totalHours - dailyOvertime - weeklyOvertime - doubleOvertime - seventhDayOvertime - sixthDayOvertime,
        daily_overtime: dailyOvertime,
        weekly_overtime: weeklyOvertime,
        double_overtime: doubleOvertime,
        seventh_day_overtime: seventhDayOvertime,
        sixth_day_overtime: sixthDayOvertime,
        daily_overtime_pay: dailyOvertimePay,
        weekly_overtime_pay: weeklyOvertimePay,
        double_overtime_pay: doubleOvertimePay,
        seventh_day_overtime_pay: seventhDayOvertimePay,
        sixth_day_overtime_pay: sixthDayOvertimePay,
        total_overtime_pay: dailyOvertimePay + weeklyOvertimePay + doubleOvertimePay + seventhDayOvertimePay + sixthDayOvertimePay
      };
    });

    res.json(overtimeData);
  } catch (error) {
    console.error('Error fetching overtime data:', error);
    res.status(500).json({ error: 'Failed to fetch overtime data' });
  }
});

// Fix the raw query syntax
router.get('/export/:restaurantId', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { restaurantId } = req.params;
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'Start date and end date are required' });
    }

    const start = new Date(startDate as string);
    const end = new Date(endDate as string);

    // Use Prisma's query builder instead of raw queries
    const timeCards = await prisma.time_cards.findMany({
      where: {
        restaurant_id: Number(restaurantId),
        time_in: {
          gte: start,
          lte: end
        },
        deleted: false
      },
      include: {
        jobs: true,
        employees: true
      }
    });

    // Process the data for export
    const exportData = timeCards.map(card => ({
      time_card_id: card.time_card_id.toString(),
      employee_name: `${card.employees?.first_name ?? ''} ${card.employees?.last_name ?? ''}`.trim(),
      job_title: card.jobs?.name ?? '',
      date: card.time_in,
      time_in: card.time_in,
      time_out: card.time_out,
      total_hours: card.total_time,
      regular_hours: card.regular_time,
      overtime_hours: Number(card.daily_overtime ?? 0) + Number(card.weekly_overtime ?? 0) + Number(card.double_overtime ?? 0) + Number(card.seventh_day_overtime ?? 0) + Number(card.sixth_day_overtime ?? 0),
      regular_pay: card.regular_pay,
      overtime_pay: Number(card.daily_ot_pay ?? 0) + Number(card.weekly_ot_pay ?? 0) + Number(card.double_ot_pay ?? 0) + Number(card.seventh_day_ot_pay ?? 0) + Number(card.sixth_day_ot_pay ?? 0),
      total_pay: card.cost
    }));

    res.json(exportData);
  } catch (error) {
    console.error('Error exporting time cards:', error);
    res.status(500).json({ error: 'Failed to export time cards' });
  }
});

// Get all time cards for a restaurant within a date range
router.get('/:restaurantId', async (req, res) => {
  try {
    const { restaurantId } = req.params;
    const { from, to } = req.query;

    console.group('All Time Cards Fetch Debug');
    console.log('Raw params:', {
      restaurantId,
      from,
      to
    });

    // Validate input parameters
    if (!restaurantId) {
      console.error('Missing required parameters');
      console.groupEnd();
      return res.status(400).json({ error: 'Restaurant ID is required' });
    }

    // Base query conditions
    const whereConditions = {
      restaurant_id: parseInt(restaurantId),
      deleted: false
    };

    // Add date range if provided
    if (from && to && typeof from === 'string' && typeof to === 'string') {
      console.log('Processing date range...');
      
      // Create Date objects for the start and end of the days
      const fromDate = new Date(from);
      fromDate.setUTCHours(0, 0, 0, 0);
      
      const toDate = new Date(to);
      toDate.setUTCHours(23, 59, 59, 999);

      console.log('Processed date range:', {
        fromDate: fromDate.toISOString(),
        toDate: toDate.toISOString()
      });

      Object.assign(whereConditions, {
        time_in: {
          gte: fromDate,
          lte: toDate
        }
      });
    }

    console.log('Final query conditions:', whereConditions);

    const timeCards = await prisma.time_cards.findMany({
      where: whereConditions,
      orderBy: {
        time_in: 'desc'
      },
      include: {
        jobs: true,
        employees: true
      }
    });

    console.log(`Found ${timeCards.length} time cards`);
    if (timeCards.length > 0) {
      console.log('First time card:', {
        time_card_id: timeCards[0].time_card_id,
        time_in: timeCards[0].time_in,
        time_out: timeCards[0].time_out,
        job_name: timeCards[0].jobs?.name,
        employee_name: `${timeCards[0].employees?.first_name} ${timeCards[0].employees?.last_name}`
      });
    }

    console.groupEnd();
    
    // Convert BigInt values to strings before sending response
    const serializedTimeCards = timeCards.map(card => {
      const base = {
        ...card,
        time_card_id: card.time_card_id.toString(),
        jobs: card.jobs ? {
          ...card.jobs,
          jobs_id: card.jobs.jobs_id.toString()
        } : null,
        total_hours: card.total_time !== undefined && card.total_time !== null ? Number(card.total_time) : 0,
        regular_pay: card.regular_pay !== undefined && card.regular_pay !== null ? Number(card.regular_pay) : 0,
        overtime_pay: [card.daily_ot_pay, card.weekly_ot_pay, card.double_ot_pay, card.seventh_day_ot_pay, card.sixth_day_ot_pay]
          .map(v => (v !== undefined && v !== null) ? Number(v) : 0).reduce((a, b) => a + b, 0),
        total_pay: card.cost !== undefined && card.cost !== null ? Number(card.cost) : 0
      };
      // Type guard for employees
      const hasEmployeeFields = (emp: any): emp is { first_name: string; last_name: string; employee_id: number|string } =>
        emp && typeof emp === 'object' && 'first_name' in emp && 'last_name' in emp && 'employee_id' in emp;
      if ('employees' in card && hasEmployeeFields(card.employees)) {
        return {
          ...base,
          employees: {
            first_name: card.employees.first_name ?? '',
            last_name: card.employees.last_name ?? '',
            employee_id: card.employees.employee_id?.toString() ?? ''
          }
        };
      } else {
        return {
          ...base,
          employees: { first_name: '', last_name: '', employee_id: '' }
        };
      }
    });
    
    res.json(serializedTimeCards);
  } catch (error) {
    console.error('Error fetching all time cards:', error);
    console.groupEnd();
    res.status(500).json({ error: 'Failed to fetch all time cards' });
  }
});

// Manager approval for grace period punches
router.post('/manager-approval', async (req, res) => {
  try {
    const { employeePin, managerPin, restaurant_id, jobs_id, action, time_in, time_out } = req.body;
    
    if (!employeePin || !managerPin || !restaurant_id || !action || !['punch_in', 'punch_out'].includes(action)) {
      return res.status(400).json({ error: 'Employee PIN, manager PIN, restaurant_id, and valid action are required' });
    }

    // Verify manager PIN (assuming managers have a special PIN format or are stored differently)
    // For now, we'll check if the manager PIN matches any employee with admin privileges
    const manager = await prisma.employees.findFirst({
      where: {
        access_code: managerPin,
        restaurant_id: Number(restaurant_id),
        status: 'Active',
      },
      include: {
        // Check if any of their jobs have admin privileges
        jobs_employees_job1Tojobs: { select: { is_admin: true } },
        jobs_employees_job2Tojobs: { select: { is_admin: true } },
        jobs_employees_job3Tojobs: { select: { is_admin: true } },
        jobs_employees_job4Tojobs: { select: { is_admin: true } },
        jobs_employees_job5Tojobs: { select: { is_admin: true } },
        jobs_employees_job6Tojobs: { select: { is_admin: true } },
      }
    });

    if (!manager) {
      return res.status(404).json({ error: 'Manager not found' });
    }

    // Check if manager has admin privileges for any job
    const hasAdminPrivileges = [
      manager.jobs_employees_job1Tojobs?.is_admin,
      manager.jobs_employees_job2Tojobs?.is_admin,
      manager.jobs_employees_job3Tojobs?.is_admin,
      manager.jobs_employees_job4Tojobs?.is_admin,
      manager.jobs_employees_job5Tojobs?.is_admin,
      manager.jobs_employees_job6Tojobs?.is_admin,
    ].some(Boolean);

    if (!hasAdminPrivileges) {
      return res.status(403).json({ error: 'Manager does not have admin privileges' });
    }

    // Now proceed with the approved punch
    if (action === 'punch_in') {
      // Call the regular punch logic but skip grace period check
      // We'll need to modify the punch endpoint to accept a managerApproved flag
      return res.status(200).json({ 
        message: 'Manager approval granted for punch in',
        managerApproved: true,
        action: 'punch_in'
      });
    } else if (action === 'punch_out') {
      // Call the regular punch out logic but skip grace period check
      return res.status(200).json({ 
        message: 'Manager approval granted for punch out',
        managerApproved: true,
        action: 'punch_out'
      });
    }

  } catch (error) {
    console.error('Error in manager approval:', error);
    res.status(500).json({ error: 'Failed to process manager approval' });
  }
});

export default router; 