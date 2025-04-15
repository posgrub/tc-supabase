import express, { Request, Response, NextFunction, RequestHandler } from 'express';
import prisma from '../lib/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const router = express.Router();

// Test the connection
prisma.$connect()
  .then(() => console.log('Prisma client connected successfully'))
  .catch(err => console.error('Prisma connection error:', err));

interface RegisterRequest {
  user_email: string;
  password: string;
  address: string;
  phone: string;
}

interface LoginRequest {
  user_email: string;
  password: string;
}

// Register route
const registerHandler: RequestHandler<{}, any, RegisterRequest> = async (req, res, next) => {
  try {
    console.log('Starting registration process...');
    const { user_email, password, address, phone } = req.body;
    console.log('Request body:', { user_email, address, phone });

    // Step 1: Check if user exists
    console.log('Step 1: Checking for existing user...');
    const existingUsers = await prisma.$queryRaw<Array<{ id: number }>>`
      SELECT id FROM users WHERE user_email = ${user_email};
    `;

    if (existingUsers.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Step 2: Hash password
    console.log('Step 2: Hashing password...');
    const password_hash = await bcrypt.hash(password, 10);

    // Step 3: Create company
    console.log('Step 3: Creating company...');
    const companyName = `${user_email.split('@')[0]}'s Company`;
    const companyResult = await prisma.$queryRaw<[{ company_id: number }]>`
      INSERT INTO companies (company_name, created_at, updated_at)
      VALUES (${companyName}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING company_id;
    `;
    const company_id = companyResult[0].company_id;
    console.log('Company created with ID:', company_id);

    // Step 4: Create user
    console.log('Step 4: Creating user...');
    const userResult = await prisma.$queryRaw<[{ id: number, user_email: string, address: string, phone: string, is_super_admin: boolean, company_id: number }]>`
      INSERT INTO users (
        user_email, password_hash, company_id, address, state, zip_code,
        phone, is_company_admin, is_super_admin, created_at, updated_at
      )
      VALUES (
        ${user_email}, ${password_hash}, ${company_id}, ${address || ''}, '', '',
        ${phone || ''}, true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )
      RETURNING id, user_email, address, phone, is_super_admin, company_id;
    `;
    const user = userResult[0];
    console.log('User created with ID:', user.id);

    // Step 5: Create restaurant and get its ID
    console.log('Step 5: Creating restaurant...');
    const restaurantResult = await prisma.$queryRaw<[{ restaurant_id: number, restaurant_name: string }]>`
      INSERT INTO restaurants (
        company_id, restaurant_name, created_at, updated_at
      )
      VALUES (
        ${company_id}, 'My Restaurant', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )
      RETURNING restaurant_id, restaurant_name;
    `;
    const restaurant = restaurantResult[0];
    console.log('Restaurant created with ID:', restaurant.restaurant_id);

    // Get user's restaurant access
    const userAccess = await prisma.user_restaurant_access.findFirst({
      where: { 
        user_id: user.id,
        restaurant_id: restaurant.restaurant_id
      },
      select: {
        can_edit_users: true,
        can_edit_labor: true,
        can_edit_settings: true,
        can_edit_skills: true,
        can_edit_termination_reasons: true,
        can_edit_time_cards: true,
        can_edit_employees: true
      }
    });

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user.id.toString(),
        companyId: user.company_id?.toString() || null
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    res.status(201).json({
      token,
      user: {
        id: user.id.toString(),
        user_email: user.user_email,
        address: user.address,
        phone: user.phone,
        is_super_admin: user.is_super_admin,
        company_id: user.company_id
      },
      restaurant: {
        restaurant_id: restaurant.restaurant_id,
        restaurant_name: restaurant.restaurant_name
      },
      userAccess: userAccess ? {
        can_edit_users: userAccess.can_edit_users,
        can_edit_labor: userAccess.can_edit_labor,
        can_edit_settings: userAccess.can_edit_settings,
        can_edit_skills: userAccess.can_edit_skills,
        can_edit_termination_reasons: userAccess.can_edit_termination_reasons,
        can_edit_time_cards: userAccess.can_edit_time_cards,
        can_edit_employees: userAccess.can_edit_employees
      } : null
    });
  } catch (error) {
    console.error('Registration error:', error);
    next(error);
  }
};

// Login route
const loginHandler: RequestHandler<{}, any, LoginRequest> = async (req, res, next) => {
  try {
    console.log('Starting login process...');
    const { user_email, password } = req.body;
    console.log('Login attempt for user:', user_email);

    // Find user using Prisma
    const user = await prisma.users.findFirst({
      where: { user_email },
      select: {
        id: true,
        user_email: true,
        password_hash: true,
        address: true,
        phone: true,
        is_super_admin: true,
        company_id: true,
        is_company_admin: true
      }
    });

    if (!user) {
      console.log('User not found:', user_email);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    console.log('Found user:', { 
      id: user.id, 
      email: user.user_email, 
      is_super_admin: user.is_super_admin,
      company_id: user.company_id,
      is_company_admin: user.is_company_admin
    });

    // Check password
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      console.log('Invalid password for user:', user_email);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Get user's restaurants with full details
    console.log('Fetching restaurants for user ID:', user.id);
    const userAccess = await prisma.user_restaurant_access.findMany({
      where: { user_id: user.id },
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

    console.log('Found restaurants:', userAccess);

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user.id.toString(),
        companyId: user.company_id?.toString() || null
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    const response = {
      token,
      user: {
        id: user.id.toString(),
        user_email: user.user_email,
        address: user.address,
        phone: user.phone,
        is_super_admin: user.is_super_admin,
        company_id: user.company_id
      },
      restaurant: userAccess[0]?.restaurant ? {
        restaurant_id: userAccess[0].restaurant.restaurant_id,
        restaurant_name: userAccess[0].restaurant.restaurant_name
      } : null,
      userAccess: userAccess[0] ? {
        can_edit_users: userAccess[0].can_edit_users,
        can_edit_labor: userAccess[0].can_edit_labor,
        can_edit_settings: userAccess[0].can_edit_settings,
        can_edit_skills: userAccess[0].can_edit_skills,
        can_edit_termination_reasons: userAccess[0].can_edit_termination_reasons,
        can_edit_time_cards: userAccess[0].can_edit_time_cards,
        can_edit_employees: userAccess[0].can_edit_employees
      } : null
    };

    console.log('Sending response:', response);
    res.json(response);
  } catch (error) {
    console.error('Login error:', error);
    next(error);
  }
};

router.post('/register', registerHandler);
router.post('/login', loginHandler);

export default router; 