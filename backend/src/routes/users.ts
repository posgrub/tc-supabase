import express, { Request, Response } from 'express';
import prisma from '../lib/prisma';
import bcrypt from 'bcryptjs';
import { authenticateToken as authMiddleware, AuthenticatedRequest as AuthReq } from '../middleware/auth';

const router = express.Router();

// Helper function to serialize BigInt values
const serializeUser = (user: any) => ({
  ...user,
  id: user.id.toString()
});

// Get current user's data
router.get('/me', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const userId = BigInt(authReq.user.userId);

    const user = await prisma.users.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get user's restaurant access with all permissions
    const userAccess = await prisma.user_restaurant_access.findFirst({
      where: { user_id: userId },
      select: {
        restaurant: {
          select: {
            restaurant_id: true,
            restaurant_name: true,
            created_at: true,
            updated_at: true
          }
        },
        // Edit permissions
        can_edit_users: true,
        can_edit_labor: true,
        can_edit_settings: true,
        can_edit_skills: true,
        can_edit_termination_reasons: true,
        can_edit_time_cards: true,
        can_edit_employees: true,
        can_edit_restaurants: true,
        can_edit_restaurant_settings: true,
        can_edit_user_restaurant_settings: true,
        can_edit_jobs: true,
        can_edit_punch: true,
        can_edit_payroll_reports: true,
        can_edit_general_settings: true,
        can_edit_audit_logs: true,
        // View permissions
        can_view_users: true,
        can_view_labor: true,
        can_view_skills: true,
        can_view_termination_reasons: true,
        can_view_time_cards: true,
        can_view_employees: true,
        can_view_restaurants: true,
        can_view_restaurant_settings: true,
        can_view_user_restaurant_settings: true,
        can_view_jobs: true,
        can_view_punch: true,
        can_view_payroll_reports: true,
        can_view_general_settings: true,
        can_view_audit_logs: true
      }
    });

    // Convert restaurant to expected format or null
    const restaurant = userAccess?.restaurant ? {
      restaurant_id: userAccess.restaurant.restaurant_id,
      restaurant_name: userAccess.restaurant.restaurant_name,
      created_at: userAccess.restaurant.created_at,
      updated_at: userAccess.restaurant.updated_at
    } : null;

    // If user is super admin, grant all permissions
    const permissions = user.is_super_admin ? {
      // Edit permissions
      can_edit_users: true,
      can_edit_labor: true,
      can_edit_settings: true,
      can_edit_skills: true,
      can_edit_termination_reasons: true,
      can_edit_time_cards: true,
      can_edit_employees: true,
      can_edit_restaurants: true,
      can_edit_restaurant_settings: true,
      can_edit_user_restaurant_settings: true,
      can_edit_jobs: true,
      can_edit_punch: true,
      can_edit_payroll_reports: true,
      can_edit_general_settings: true,
      can_edit_audit_logs: true,
      // View permissions
      can_view_users: true,
      can_view_labor: true,
      can_view_skills: true,
      can_view_termination_reasons: true,
      can_view_time_cards: true,
      can_view_employees: true,
      can_view_restaurants: true,
      can_view_restaurant_settings: true,
      can_view_user_restaurant_settings: true,
      can_view_jobs: true,
      can_view_punch: true,
      can_view_payroll_reports: true,
      can_view_general_settings: true,
      can_view_audit_logs: true
    } : userAccess ? {
      // Edit permissions
      can_edit_users: userAccess.can_edit_users || false,
      can_edit_labor: userAccess.can_edit_labor || false,
      can_edit_settings: userAccess.can_edit_settings || false,
      can_edit_skills: userAccess.can_edit_skills || false,
      can_edit_termination_reasons: userAccess.can_edit_termination_reasons || false,
      can_edit_time_cards: userAccess.can_edit_time_cards || false,
      can_edit_employees: userAccess.can_edit_employees || false,
      can_edit_restaurants: userAccess.can_edit_restaurants || false,
      can_edit_restaurant_settings: userAccess.can_edit_restaurant_settings || false,
      can_edit_user_restaurant_settings: userAccess.can_edit_user_restaurant_settings || false,
      can_edit_jobs: userAccess.can_edit_jobs || false,
      can_edit_punch: userAccess.can_edit_punch || false,
      can_edit_payroll_reports: userAccess.can_edit_payroll_reports || false,
      can_edit_general_settings: userAccess.can_edit_general_settings || false,
      can_edit_audit_logs: userAccess.can_edit_audit_logs || false,
      // View permissions
      can_view_users: userAccess.can_view_users || false,
      can_view_labor: userAccess.can_view_labor || false,
      can_view_skills: userAccess.can_view_skills || false,
      can_view_termination_reasons: userAccess.can_view_termination_reasons || false,
      can_view_time_cards: userAccess.can_view_time_cards || false,
      can_view_employees: userAccess.can_view_employees || false,
      can_view_restaurants: userAccess.can_view_restaurants || false,
      can_view_restaurant_settings: userAccess.can_view_restaurant_settings || false,
      can_view_user_restaurant_settings: userAccess.can_view_user_restaurant_settings || false,
      can_view_jobs: userAccess.can_view_jobs || false,
      can_view_punch: userAccess.can_view_punch || false,
      can_view_payroll_reports: userAccess.can_view_payroll_reports || false,
      can_view_general_settings: userAccess.can_view_general_settings || false,
      can_view_audit_logs: userAccess.can_view_audit_logs || false
    } : null;

    res.json({
      user: serializeUser(user),
      restaurant,
      userAccess: permissions
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all users for the same company
router.get('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const userId = BigInt(authReq.user.userId);

    // First get the company_id of the current user using Prisma ORM
    const currentUser = await prisma.users.findUnique({
      where: { id: userId },
      select: { company_id: true }
    });

    if (!currentUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    const companyId = currentUser.company_id;

    // Get all users from the same company using Prisma ORM
    const users = await prisma.users.findMany({
      where: { company_id: companyId },
      select: {
        id: true,
        user_email: true,
        address: true,
        phone: true,
        is_super_admin: true,
        company_id: true
      },
      orderBy: { user_email: 'asc' }
    });

    // Serialize BigInt values before sending response
    const serializedUsers = users.map(serializeUser);
    res.json(serializedUsers);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a new user
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const userId = BigInt(authReq.user.userId);
    const { user_email, password, address, phone } = req.body;

    // First get the company_id of the current user using Prisma ORM
    const currentUser = await prisma.users.findUnique({
      where: { id: userId },
      select: { company_id: true }
    });

    if (!currentUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    const companyId = currentUser.company_id;

    // Check if user already exists using Prisma ORM
    const existingUser = await prisma.users.findUnique({
      where: { user_email }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const password_hash = await bcrypt.hash(password, 10);

    try {
      // Create new user with Prisma ORM
      const newUser = await prisma.users.create({
        data: {
          user_email,
          password_hash,
          company_id: companyId,
          address: address || '',
          phone: phone || '',
          is_super_admin: false,
          is_company_admin: false
        },
        select: {
          id: true,
          user_email: true,
          address: true,
          phone: true,
          is_super_admin: true,
          is_company_admin: true,
          company_id: true
        }
      });

      // Get all restaurants for the company using Prisma ORM
      const restaurants = await prisma.restaurants.findMany({
        where: { company_id: companyId },
        select: { restaurant_id: true }
      });

      // Create user restaurant access records for each restaurant using Prisma ORM
      if (restaurants.length > 0) {
        await prisma.user_restaurant_access.createMany({
          data: restaurants.map(restaurant => ({
            user_id: newUser.id,
            restaurant_id: restaurant.restaurant_id,
            // Edit permissions
            can_edit_users: false,
            can_edit_labor: false,
            can_edit_settings: false,
            can_edit_skills: false,
            can_edit_termination_reasons: false,
            can_edit_time_cards: false,
            can_edit_employees: false,
            can_edit_restaurants: false,
            can_edit_restaurant_settings: false,
            can_edit_user_restaurant_settings: false,
            can_edit_jobs: false,
            can_edit_punch: false,
            can_edit_payroll_reports: false,
            can_edit_general_settings: false,
            can_edit_audit_logs: false,
            // View permissions
            can_view_users: false,
            can_view_labor: false,
            can_view_skills: false,
            can_view_termination_reasons: false,
            can_view_time_cards: false,
            can_view_employees: false,
            can_view_restaurants: false,
            can_view_restaurant_settings: false,
            can_view_user_restaurant_settings: false,
            can_view_jobs: false,
            can_view_punch: false,
            can_view_payroll_reports: false,
            can_view_general_settings: false,
            can_view_audit_logs: false
          }))
        });
      }

      // Serialize the response to handle BigInt
      const response = {
        ...serializeUser(newUser),
        assigned_restaurants: restaurants.length
      };

      // Log the user creation
      try {
        const restaurantId = restaurants.length > 0 ? restaurants[0].restaurant_id : 1;
        const userData = {
          user_email: newUser.user_email,
          company_id: newUser.company_id,
          is_company_admin: newUser.is_company_admin,
          is_super_admin: newUser.is_super_admin,
          address: newUser.address,
          state: '',
          zip_code: '',
          phone: newUser.phone
        };
        
        await prisma.$executeRawUnsafe(`
          SELECT log_user_creation(
            ${userId},
            ${newUser.id},
            ${restaurantId},
            '${JSON.stringify(userData)}'::jsonb,
            '${req.ip || ''}',
            '${req.get('User-Agent') || ''}'
          )
        `);
      } catch (logError) {
        console.error('Error logging user creation:', logError);
        // Don't fail the request if logging fails
      }

      res.status(201).json(response);
    } catch (error: any) {
      // Check for unique constraint violation
      if (error.code === 'P2002' && error.meta?.target?.includes('company_id')) {
        return res.status(400).json({ 
          error: 'Cannot create user: Company already has a super admin. Only one super admin is allowed per company.' 
        });
      }
      throw error; // Re-throw other errors
    }
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router; 