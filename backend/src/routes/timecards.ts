import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth';
import { z } from 'zod';

const router = express.Router();
const prisma = new PrismaClient();

// Schema for validating time card data
const timeCardSchema = z.object({
  restaurant_id: z.number(),
  owner_id: z.number(),
  jobs_id: z.number(),
  pay_rate: z.number(),
  time_in: z.string().min(1, "Time in is required"),
  time_out: z.string().or(z.null()),
  break1_time_in: z.string().nullable(),
  break1_time_out: z.string().nullable(),
  break2_time_in: z.string().nullable(),
  break2_time_out: z.string().nullable(),
  adjustment1: z.number().optional(),
  adjustment2: z.number().optional(),
  adjustment3: z.number().optional(),
  adjustment4: z.number().optional(),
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

// Helper function to combine date and time in restaurant's timezone
function combineDateAndTime(date: string, time: string, timeZone: string): Date {
  const [hours, minutes] = time.split(':');
  const [year, month, day] = date.split('-').map(Number);
  
  // Create date in the specified timezone
  const dateString = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T${hours}:${minutes}:00`;
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });

  // Parse the date in the correct timezone
  const localDate = new Date(dateString);
  const parts = formatter.formatToParts(localDate);
  const tzDate = new Date(Date.UTC(
    parseInt(parts.find(p => p.type === 'year')?.value || '0'),
    parseInt(parts.find(p => p.type === 'month')?.value || '0') - 1,
    parseInt(parts.find(p => p.type === 'day')?.value || '0'),
    parseInt(parts.find(p => p.type === 'hour')?.value || '0'),
    parseInt(parts.find(p => p.type === 'minute')?.value || '0'),
    parseInt(parts.find(p => p.type === 'second')?.value || '0')
  ));

  return tzDate;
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
    const serializedTimeCards = timeCards.map(card => ({
      ...card,
      time_card_id: card.time_card_id.toString(),
      jobs: card.jobs ? {
        ...card.jobs,
        jobs_id: card.jobs.jobs_id.toString()
      } : null
    }));
    
    res.json(serializedTimeCards);
  } catch (error) {
    console.error('Error fetching time cards:', error);
    console.groupEnd();
    res.status(500).json({ error: 'Failed to fetch time cards' });
  }
});

// Create a new time card
router.post('/', authenticateToken, async (req, res) => {
  try {
    console.group('Time Card Creation Debug');
    console.log('Received request body:', req.body);

    // Validate the request body
    const data = timeCardSchema.parse(req.body);
    console.log('Validated data:', data);
    
    // Additional validation for time_in
    if (!data.time_in || !data.time_in.includes('T')) {
      return res.status(400).json({ 
        error: 'Invalid time_in format. Must be in ISO format (YYYY-MM-DDTHH:mm:ss)' 
      });
    }

    // Get restaurant timezone
    const timeZone = await getRestaurantTimeZone(data.restaurant_id);
    console.log('Restaurant timezone:', timeZone);

    // Parse dates from the input strings
    const timeInDate = data.time_in.split('T')[0];
    const timeInTime = data.time_in.split('T')[1].slice(0, 5);
    
    if (!timeInDate || !timeInTime) {
      return res.status(400).json({ 
        error: 'Invalid time_in format. Must include both date and time.' 
      });
    }

    const timeIn = combineDateAndTime(timeInDate, timeInTime, timeZone);
    
    let timeOut = null;
    if (data.time_out) {
      const timeOutDate = data.time_out.split('T')[0];
      const timeOutTime = data.time_out.split('T')[1].slice(0, 5);
      timeOut = combineDateAndTime(timeOutDate, timeOutTime, timeZone);
    }

    // Check for overlapping time cards
    const hasOverlap = await checkOverlappingTimeCards(data.owner_id, timeIn, timeOut);
    if (hasOverlap) {
      return res.status(400).json({ 
        error: 'Overlapping time card exists for this employee during the specified time period' 
      });
    }

    let regularTime = 0;
    let breakTime = 0;
    let totalTime = 0;

    if (timeOut) {
      regularTime = (timeOut.getTime() - timeIn.getTime()) / (1000 * 60 * 60);
      totalTime = regularTime - breakTime;
    }

    // Only calculate break time if break times are provided
    if (data.break1_time_in && data.break1_time_out) {
      const break1In = combineDateAndTime(timeInDate, data.break1_time_in, timeZone);
      const break1Out = combineDateAndTime(timeInDate, data.break1_time_out, timeZone);
      breakTime += (break1Out.getTime() - break1In.getTime()) / (1000 * 60 * 60);
    }

    if (data.break2_time_in && data.break2_time_out) {
      const break2In = combineDateAndTime(timeInDate, data.break2_time_in, timeZone);
      const break2Out = combineDateAndTime(timeInDate, data.break2_time_out, timeZone);
      breakTime += (break2Out.getTime() - break2In.getTime()) / (1000 * 60 * 60);
    }

    console.log('Time calculations:', {
      timeIn: timeIn.toISOString(),
      timeOut: timeOut?.toISOString(),
      regularTime,
      breakTime,
      totalTime,
      timeZone
    });

    const timeCard = await prisma.time_cards.create({
      data: {
        ...data,
        time_in: timeIn.toISOString(),
        time_out: timeOut?.toISOString() || null,
        break1_time_in: data.break1_time_in || null,
        break1_time_out: data.break1_time_out || null,
        break2_time_in: data.break2_time_in || null,
        break2_time_out: data.break2_time_out || null,
        regular_time: regularTime,
        break_time: breakTime,
        total_time: totalTime,
        deleted: false,
        delete_count: 0,
        added: true,
        edited: false,
      },
    });

    console.log('Created time card:', timeCard);
    console.groupEnd();

    // Convert BigInt to string before sending response
    const responseData = {
      ...timeCard,
      time_card_id: timeCard.time_card_id.toString()
    };

    res.status(201).json(responseData);
  } catch (error) {
    console.error('Error creating time card:', error);
    if (error instanceof z.ZodError) {
      console.log('Validation errors:', error.errors);
      res.status(400).json({ error: 'Invalid time card data', details: error.errors });
    } else {
      res.status(500).json({ error: 'Failed to create time card' });
    }
  }
});

// Update a time card
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const data = timeCardSchema.parse(req.body);
    
    // Get restaurant timezone
    const timeZone = await getRestaurantTimeZone(data.restaurant_id);
    console.log('Restaurant timezone for update:', timeZone);

    // Parse time_in with proper date and timezone
    const timeIn = combineDateAndTime(
      data.time_in.split('T')[0],
      data.time_in.split('T')[1].slice(0, 5),
      timeZone
    );
    
    let timeOut = null;
    if (data.time_out) {
      timeOut = combineDateAndTime(
        data.time_out.split('T')[0],
        data.time_out.split('T')[1].slice(0, 5),
        timeZone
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

    let regularTime = 0;
    let breakTime = 0;
    let totalTime = 0;

    if (timeOut) {
      regularTime = (timeOut.getTime() - timeIn.getTime()) / (1000 * 60 * 60);
    }

    if (data.break1_time_in && data.break1_time_out) {
      const break1In = combineDateAndTime(data.time_in.split('T')[0], data.break1_time_in, timeZone);
      const break1Out = combineDateAndTime(data.time_in.split('T')[0], data.break1_time_out, timeZone);
      breakTime += (break1Out.getTime() - break1In.getTime()) / (1000 * 60 * 60);
    }

    if (data.break2_time_in && data.break2_time_out) {
      const break2In = combineDateAndTime(data.time_in.split('T')[0], data.break2_time_in, timeZone);
      const break2Out = combineDateAndTime(data.time_in.split('T')[0], data.break2_time_out, timeZone);
      breakTime += (break2Out.getTime() - break2In.getTime()) / (1000 * 60 * 60);
    }

    totalTime = regularTime - breakTime;

    console.log('Time calculations for update:', {
      timeIn: timeIn.toISOString(),
      timeOut: timeOut?.toISOString(),
      regularTime,
      breakTime,
      totalTime,
      timeZone
    });

    const timeCard = await prisma.time_cards.update({
      where: { time_card_id: BigInt(id) },
      data: {
        ...data,
        time_in: timeIn.toISOString(),
        time_out: timeOut?.toISOString() || null,
        break1_time_in: data.break1_time_in || null,
        break1_time_out: data.break1_time_out || null,
        break2_time_in: data.break2_time_in || null,
        break2_time_out: data.break2_time_out || null,
        regular_time: regularTime,
        break_time: breakTime,
        total_time: totalTime,
        edited: true,
      },
    });

    // Convert BigInt to string before sending response
    const responseData = {
      ...timeCard,
      time_card_id: timeCard.time_card_id.toString()
    };

    res.json(responseData);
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
router.delete('/:id', authenticateToken, async (req, res) => {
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

    res.json(responseData);
  } catch (error) {
    console.error('Error deleting time card:', error);
    res.status(500).json({ error: 'Failed to delete time card' });
  }
});

const checkForOverlappingTimeCards = (newTimeIn: string, newTimeOut: string): boolean => {
    if (!selectedEmployee || !timeCards || !newTimeIn || !newTimeOut || !restaurantSettings) return false;
    
    // Get restaurant's timezone
    const timeZone = restaurantSettings.time_zone.replace('_', '/');
    
    // Convert new times to UTC timestamps while preserving the local time in restaurant's timezone
    const newStartDate = new Date(newTimeIn);
    const newEndDate = new Date(newTimeOut);

    // ... rest of the function implementation ...

    const hasOverlap = (
        (newStart >= cardStart && newStart < cardEnd) || // New start during existing shift
        (newEnd > cardStart && newEnd <= cardEnd) || // New end during existing shift
        (newStart <= cardStart && newEnd >= cardEnd) || // New shift contains existing
        (newStart >= cardStart && newEnd <= cardEnd) // Existing shift contains new
    );

    console.log('Overlap Check:', {
        timeZone,
        newShift: {
            start: new Date(newStart).toLocaleString('en-US', { timeZone }),
            end: new Date(newEnd).toLocaleString('en-US', { timeZone })
        },
        existingShift: {
            start: new Date(cardStart).toLocaleString('en-US', { timeZone }),
            end: new Date(cardEnd).toLocaleString('en-US', { timeZone })
        }
    });

    return hasOverlap;
};

const validateTimeCardData = (data: FormData): string[] => {
    // ... other validations ...
    
    if (errors.length === 0 && restaurantSettings) {
        const timeIn = combineDateAndTime(data.date_in, data.time_in);
        const timeOut = combineDateAndTime(data.date_out, data.time_out);
        
        // Check for overlapping time cards
        if (checkForOverlappingTimeCards(timeIn, timeOut)) {
            errors.push('This time period overlaps with an existing time card for this employee');
        }
    }
};

export default router; 