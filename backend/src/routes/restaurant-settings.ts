import express, { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticateToken as authMiddleware, AuthenticatedRequest as AuthReq } from '../middleware/auth';
import { Prisma } from '@prisma/client';

const router = express.Router();

// Utility: Convert 'hh:mm AM/PM' to Date object (for TIME field)
function timeStringToDate(time12: string): Date | null {
  if (!time12) return null;
  // Try 'hh:mm AM/PM'
  let clean = time12.trim().replace(/\s+/, ' ');
  let match = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match) {
    let [_, hourStr, minuteStr, period] = match;
    let hours = parseInt(hourStr, 10);
    let minutes = parseInt(minuteStr, 10);
    if (period.toUpperCase() === 'PM' && hours !== 12) hours += 12;
    if (period.toUpperCase() === 'AM' && hours === 12) hours = 0;
    return new Date(1970, 0, 1, hours, minutes, 0);
  }
  // Try 'HH:mm:ss'
  match = clean.match(/^(\d{1,2}):(\d{2}):(\d{2})$/);
  if (match) {
    let [_, hourStr, minuteStr, secondStr] = match;
    let hours = parseInt(hourStr, 10);
    let minutes = parseInt(minuteStr, 10);
    let seconds = parseInt(secondStr, 10);
    return new Date(1970, 0, 1, hours, minutes, seconds);
  }
  // Try 'HH:mm'
  match = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (match) {
    let [_, hourStr, minuteStr] = match;
    let hours = parseInt(hourStr, 10);
    let minutes = parseInt(minuteStr, 10);
    return new Date(1970, 0, 1, hours, minutes, 0);
  }
  return null;
}

// Utility: Convert Date object (from TIME field) to 'hh:mm AM/PM'
function dateToTimeString(date: Date | string | null): string {
  if (!date) return '';
  const d = new Date(date);
  let hours = d.getHours();
  const minutes = d.getMinutes();
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${minutes.toString().padStart(2, '0')} ${period}`;
}

// Utility: Convert timezone string to Prisma enum value
function convertTimezoneToEnum(timezone: string | null): string | null {
  if (!timezone) return null;
  
  // Map common timezone formats to Prisma enum values
  const timezoneMap: { [key: string]: string } = {
    'UTC': 'UTC',
    'US/Eastern': 'US_Eastern',
    'US/Central': 'US_Central', 
    'US/Mountain': 'US_Mountain',
    'US/Pacific': 'US_Pacific',
    'America/New_York': 'America_New_York',
    'America/Chicago': 'America_Chicago',
    'America/Denver': 'America_Denver',
    'America/Los_Angeles': 'America_Los_Angeles',
    // Also handle the enum values directly
    'US_Eastern': 'US_Eastern',
    'US_Central': 'US_Central',
    'US_Mountain': 'US_Mountain', 
    'US_Pacific': 'US_Pacific',
    'America_New_York': 'America_New_York',
    'America_Chicago': 'America_Chicago',
    'America_Denver': 'America_Denver',
    'America_Los_Angeles': 'America_Los_Angeles'
  };
  
  return timezoneMap[timezone] || null;
}

// Get restaurant settings
router.get('/:restaurantId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { restaurantId } = req.params;
    const userId = BigInt(authReq.user.userId);

    // Get user details and check if super admin using Prisma ORM
    const currentUser = await prisma.users.findUnique({
      where: { id: userId },
      select: {
        id: true,
        company_id: true,
        is_super_admin: true
      }
    });

    if (!currentUser?.company_id) {
      return res.status(404).json({ error: 'User not found or not associated with a company' });
    }

    const companyId = currentUser.company_id;
    const isSuperAdmin = currentUser.is_super_admin;

    // Verify restaurant belongs to user's company using Prisma ORM
    const restaurant = await prisma.restaurants.findFirst({
      where: {
        restaurant_id: parseInt(restaurantId),
        company_id: companyId
      }
    });

    if (!restaurant) {
      return res.status(403).json({ error: 'Access denied to this restaurant' });
    }

    // If not super admin, check user_restaurant_access permissions using Prisma ORM
    if (!isSuperAdmin) {
      const access = await prisma.user_restaurant_access.findFirst({
        where: {
          user_id: userId,
          restaurant_id: parseInt(restaurantId)
        },
        select: { 
          can_view_restaurant_settings: true,
          can_view_time_cards: true,
          can_view_payroll_reports: true
        }
      });

      if (!access?.can_view_restaurant_settings && !access?.can_view_time_cards && !access?.can_view_payroll_reports) {
        return res.status(403).json({ error: 'You do not have permission to view restaurant settings, time cards, or payroll reports' });
      }
    }

    // Get restaurant settings using Prisma ORM
    const settings = await prisma.restaurant_settings.findFirst({
      where: { restaurant_id: parseInt(restaurantId) }
    });

    if (!settings) {
      // Create default settings if none exist using Prisma ORM
      const defaultSettings = await prisma.restaurant_settings.create({
        data: { restaurant_id: parseInt(restaurantId) }
      });
      return res.json(defaultSettings);
    }

    // After updating or fetching, make a copy for the response and convert automatic_clock_out to string only in the response
    let responseResult: any = {};
    if (settings) {
      responseResult = { ...settings };
      if (settings.automatic_clock_out instanceof Date) {
        responseResult.automatic_clock_out = dateToTimeString(settings.automatic_clock_out);
      } else if (typeof settings.automatic_clock_out === 'string') {
        responseResult.automatic_clock_out = settings.automatic_clock_out;
      } else {
        responseResult.automatic_clock_out = '';
      }
      
      // Convert timezone enum back to frontend format
      if (responseResult.time_zone) {
        // Convert enum values back to standard timezone format for frontend
        const timezoneMap: { [key: string]: string } = {
          'UTC': 'UTC',
          'US_Eastern': 'US/Eastern',
          'US_Central': 'US/Central',
          'US_Mountain': 'US/Mountain', 
          'US_Pacific': 'US/Pacific',
          'America_New_York': 'America/New_York',
          'America_Chicago': 'America/Chicago',
          'America_Denver': 'America/Denver',
          'America_Los_Angeles': 'America/Los_Angeles'
        };
        responseResult.time_zone = timezoneMap[responseResult.time_zone] || responseResult.time_zone;
      }
    }

    res.json(responseResult);
  } catch (error) {
    console.error('Error fetching restaurant settings:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update restaurant settings
router.put('/:restaurantId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { restaurantId } = req.params;
    const userId = BigInt(authReq.user.userId);
    const settings = req.body;

    // Get user details using Prisma ORM
    const currentUser = await prisma.users.findUnique({
      where: { id: userId },
      select: {
        id: true,
        company_id: true,
        is_super_admin: true
      }
    });

    if (!currentUser?.company_id) {
      return res.status(404).json({ error: 'User not found or not associated with a company' });
    }

    const companyId = currentUser.company_id;
    const isSuperAdmin = currentUser.is_super_admin;

    // Verify restaurant belongs to user's company using Prisma ORM
    const restaurant = await prisma.restaurants.findFirst({
      where: {
        restaurant_id: parseInt(restaurantId),
        company_id: companyId
      }
    });

    if (!restaurant) {
      return res.status(403).json({ error: 'Access denied to this restaurant' });
    }

    // If not super admin, check user_restaurant_access permissions using Prisma ORM
    if (!isSuperAdmin) {
      const access = await prisma.user_restaurant_access.findFirst({
        where: {
          user_id: userId,
          restaurant_id: parseInt(restaurantId)
        },
        select: { can_edit_restaurant_settings: true }
      });

      if (!access?.can_edit_restaurant_settings) {
        return res.status(403).json({ error: 'You do not have permission to edit restaurant settings' });
      }
    }

    // Remove read-only fields
    delete settings.restaurant_settings_id;
    delete settings.restaurant_id;
    delete settings.created_at;
    delete settings.updated_at;

    // Convert date strings to Date objects if they exist (except automatic_clock_out)
    if (settings.continuous_start_date) {
      settings.continuous_start_date = new Date(settings.continuous_start_date);
    }

    // In the PUT route, ensure settings.automatic_clock_out is only a Date or null before saving
    if (settings.automatic_clock_out) {
      if (typeof settings.automatic_clock_out === 'string') {
        settings.automatic_clock_out = timeStringToDate(settings.automatic_clock_out);
      } else if (!(settings.automatic_clock_out instanceof Date)) {
        settings.automatic_clock_out = null;
      }
    }

    // Convert timezone string to Prisma enum value
    if (settings.time_zone) {
      console.log('Original timezone from frontend:', settings.time_zone);
      const convertedTimezone = convertTimezoneToEnum(settings.time_zone);
      console.log('Converted timezone for Prisma:', convertedTimezone);
      if (convertedTimezone) {
        settings.time_zone = convertedTimezone;
      } else {
        // If invalid timezone, set to UTC
        console.log('Invalid timezone, setting to UTC');
        settings.time_zone = 'UTC';
      }
    }

    // Log the incoming settings and the final data being sent to Prisma
    console.log('Incoming settings:', settings);
    console.log('Final data being sent to Prisma:', settings);

    // Update restaurant settings using Prisma ORM
    const result = await prisma.restaurant_settings.update({
      where: {
        restaurant_id: parseInt(restaurantId)
      },
      data: settings
    });

    // In the GET and PUT routes, after fetching or updating, prepare a response object with automatic_clock_out as a string for the frontend
    let responseResult: any = {};
    if (result) {
      responseResult = { ...result };
      if (result.automatic_clock_out instanceof Date) {
        responseResult.automatic_clock_out = dateToTimeString(result.automatic_clock_out);
      } else if (typeof result.automatic_clock_out === 'string') {
        responseResult.automatic_clock_out = result.automatic_clock_out;
      } else {
        responseResult.automatic_clock_out = '';
      }
      
      // Convert timezone enum back to frontend format
      if (responseResult.time_zone) {
        // Convert enum values back to standard timezone format for frontend
        const timezoneMap: { [key: string]: string } = {
          'UTC': 'UTC',
          'US_Eastern': 'US/Eastern',
          'US_Central': 'US/Central',
          'US_Mountain': 'US/Mountain', 
          'US_Pacific': 'US/Pacific',
          'America_New_York': 'America/New_York',
          'America_Chicago': 'America/Chicago',
          'America_Denver': 'America/Denver',
          'America_Los_Angeles': 'America/Los_Angeles'
        };
        responseResult.time_zone = timezoneMap[responseResult.time_zone] || responseResult.time_zone;
      }
    }

    res.json(responseResult);
  } catch (error) {
    console.error('Error updating restaurant settings:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        return res.status(404).json({ error: 'Restaurant settings not found' });
      }
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router; 