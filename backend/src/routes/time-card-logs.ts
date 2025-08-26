import express, { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticateToken as authMiddleware, AuthenticatedRequest as AuthReq } from '../middleware/auth';

const router = express.Router();

// Helper function to convert BigInt values to strings, preserving Date objects
const convertBigIntsToStrings = (obj: any): any => {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (obj instanceof Date) {
    return obj;
  }
  
  if (typeof obj === 'bigint') {
    return obj.toString();
  }
  
  if (Array.isArray(obj)) {
    return obj.map(convertBigIntsToStrings);
  }
  
  if (typeof obj === 'object') {
    const converted: any = {};
    for (const [key, value] of Object.entries(obj)) {
      converted[key] = convertBigIntsToStrings(value);
    }
    return converted;
  }
  
  return obj;
};

// Get time card logs for a restaurant with filtering
router.get('/:restaurantId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { restaurantId } = req.params;
    const { 
      employeeId, 
      actionType, 
      startDate, 
      endDate, 
      page = '1', 
      limit = '50',
      timeCardId 
    } = req.query;

    const userId = BigInt(authReq.user.userId);

    // Get user details and check if super admin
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

    // Verify restaurant belongs to user's company
    const restaurant = await prisma.restaurants.findFirst({
      where: {
        restaurant_id: parseInt(restaurantId),
        company_id: companyId
      }
    });

    if (!restaurant) {
      return res.status(403).json({ error: 'Access denied to this restaurant' });
    }

    // If not super admin, check user_restaurant_access permissions
    if (!isSuperAdmin) {
      const access = await prisma.user_restaurant_access.findFirst({
        where: {
          user_id: userId,
          restaurant_id: parseInt(restaurantId)
        },
        select: { can_view_audit_logs: true }
      });

      if (!access?.can_view_audit_logs) {
        return res.status(403).json({ error: 'You do not have permission to view audit logs' });
      }
    }

    // Build where clause for filtering
    const whereClause: any = {
      restaurant_id: parseInt(restaurantId)
    };

    if (employeeId) {
      whereClause.owner_id = parseInt(employeeId as string);
    }

    if (actionType) {
      whereClause.action_type = actionType;
    }

    if (timeCardId) {
      whereClause.time_card_id = parseInt(timeCardId as string);
    }

    if (startDate || endDate) {
      whereClause.created_at = {};
      if (startDate) {
        // Set to midnight UTC
        const start = new Date(startDate as string);
        start.setUTCHours(0, 0, 0, 0);
        whereClause.created_at.gte = start;
        console.log('DEBUG startDate:', startDate, 'start (UTC):', start.toISOString());
      }
      if (endDate) {
        // Set to end of day UTC
        const end = new Date(endDate as string);
        end.setUTCHours(23, 59, 59, 999);
        whereClause.created_at.lte = end;
        console.log('DEBUG endDate:', endDate, 'end (UTC):', end.toISOString());
      }
    }
    console.log('DEBUG final whereClause:', JSON.stringify(whereClause, null, 2));

    // Calculate pagination
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    // Get logs with related data
    const logs = await prisma.time_card_logs.findMany({
      where: whereClause,
      include: {
        employees_time_card_logs_owner_idToemployees: {
          select: {
            first_name: true,
            last_name: true,
            nickname: true,
            employee_id: true
          }
        },
        time_cards: {
          select: {
            time_card_id: true,
            time_in: true,
            time_out: true,
            total_time: true
          }
        },
        users: {
          select: {
            user_email: true
          }
        }
      },
      orderBy: {
        created_at: 'desc'
      },
      skip,
      take: limitNum
    });

    // Debug: log the created_at values of the returned logs
    console.log('Returned logs:', logs.map(l => ({ log_id: l.log_id, created_at: l.created_at })));

    // Get total count for pagination
    const totalCount = await prisma.time_card_logs.count({
      where: whereClause
    });

    // Get unique action types for filter dropdown
    const actionTypes = await prisma.time_card_logs.findMany({
      where: { restaurant_id: parseInt(restaurantId) },
      select: { action_type: true },
      distinct: ['action_type'],
      orderBy: { action_type: 'asc' }
    });

    // Get employees for filter dropdown
    const employees = await prisma.employees.findMany({
      where: { restaurant_id: parseInt(restaurantId) },
      select: {
        employee_id: true,
        first_name: true,
        last_name: true,
        nickname: true
      },
      orderBy: [
        { last_name: 'asc' },
        { first_name: 'asc' }
      ]
    });

    // Convert BigInt values to strings before sending response
    const convertedLogs = convertBigIntsToStrings(logs);
    const convertedEmployees = convertBigIntsToStrings(employees);

    res.json({
      logs: convertedLogs,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limitNum)
      },
      filters: {
        actionTypes: actionTypes.map(at => at.action_type),
        employees: convertedEmployees
      }
    });

  } catch (error) {
    console.error('Error fetching time card logs:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get specific log details
router.get('/:restaurantId/:logId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { restaurantId, logId } = req.params;
    const userId = BigInt(authReq.user.userId);

    // Get user details and check if super admin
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

    // Verify restaurant belongs to user's company
    const restaurant = await prisma.restaurants.findFirst({
      where: {
        restaurant_id: parseInt(restaurantId),
        company_id: companyId
      }
    });

    if (!restaurant) {
      return res.status(403).json({ error: 'Access denied to this restaurant' });
    }

    // If not super admin, check user_restaurant_access permissions
    if (!isSuperAdmin) {
      const access = await prisma.user_restaurant_access.findFirst({
        where: {
          user_id: userId,
          restaurant_id: parseInt(restaurantId)
        },
        select: { can_view_audit_logs: true }
      });

      if (!access?.can_view_audit_logs) {
        return res.status(403).json({ error: 'You do not have permission to view audit logs' });
      }
    }

    // Get specific log with all related data
    const log = await prisma.time_card_logs.findFirst({
      where: {
        log_id: BigInt(logId),
        restaurant_id: parseInt(restaurantId)
      },
      include: {
        employees_time_card_logs_owner_idToemployees: {
          select: {
            first_name: true,
            last_name: true,
            nickname: true,
            employee_id: true
          }
        },
        time_cards: {
          select: {
            time_card_id: true,
            time_in: true,
            time_out: true,
            total_time: true,
            regular_time: true,
            daily_overtime: true,
            weekly_overtime: true,
            double_overtime: true,
            pay_rate: true
          }
        },
        users: {
          select: {
            user_email: true
          }
        }
      }
    });

    if (!log) {
      return res.status(404).json({ error: 'Log not found' });
    }

    // Convert BigInt values to strings before sending response
    const convertedLog = convertBigIntsToStrings(log);

    res.json(convertedLog);

  } catch (error) {
    console.error('Error fetching time card log details:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router; 