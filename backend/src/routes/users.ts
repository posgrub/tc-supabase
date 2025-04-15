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

    // Get user data with Prisma ORM
    const user = await prisma.users.findUnique({
      where: { id: userId },
      select: {
        id: true,
        user_email: true,
        address: true,
        phone: true,
        is_super_admin: true,
        company_id: true
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get user's restaurants with full details using Prisma ORM
    const userAccess = await prisma.user_restaurant_access.findMany({
      where: { user_id: userId },
      select: {
        restaurant_id: true,
        can_edit_users: true,
        can_edit_labor: true,
        can_edit_settings: true,
        can_edit_skills: true,
        can_edit_termination_reasons: true,
        can_edit_time_cards: true,
        can_edit_employees: true,
        restaurant: {
          select: {
            restaurant_id: true,
            restaurant_name: true,
            created_at: true,
            updated_at: true
          }
        }
      },
      orderBy: { restaurant_id: 'asc' },
      take: 1
    });

    console.log('Found restaurants for user:', userAccess);

    res.json({
      user: serializeUser(user),
      restaurant: userAccess[0]?.restaurant || null,
      userAccess: userAccess[0] ? {
        can_edit_users: userAccess[0].can_edit_users,
        can_edit_labor: userAccess[0].can_edit_labor,
        can_edit_settings: userAccess[0].can_edit_settings,
        can_edit_skills: userAccess[0].can_edit_skills,
        can_edit_termination_reasons: userAccess[0].can_edit_termination_reasons,
        can_edit_time_cards: userAccess[0].can_edit_time_cards,
        can_edit_employees: userAccess[0].can_edit_employees
      } : null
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
            can_edit_users: false,
            can_edit_labor: false,
            can_edit_settings: false,
            can_edit_skills: false,
            can_edit_termination_reasons: false,
            can_edit_time_cards: false,
            can_edit_employees: false
          }))
        });
      }

      // Serialize the response to handle BigInt
      const response = {
        ...serializeUser(newUser),
        assigned_restaurants: restaurants.length
      };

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