import express, { Request, Response, NextFunction, RequestHandler } from 'express';
import prisma from '../lib/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import fs from 'fs';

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
    const existingUser = await prisma.users.findUnique({
      where: { user_email }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Step 2: Hash password
    console.log('Step 2: Hashing password...');
    const password_hash = await bcrypt.hash(password, 10);

    // Step 3: Create company
    console.log('Step 3: Creating company...');
    const companyName = `${user_email.split('@')[0]}'s Company`;
    const company = await prisma.companies.create({
      data: {
        company_name: companyName
      }
    });
    console.log('Company created with ID:', company.company_id);

    // Step 4: Create user
    console.log('Step 4: Creating user...');
    const user = await prisma.users.create({
      data: {
        user_email,
        password_hash,
        company_id: company.company_id,
        address: address || '',
        phone: phone || '',
        is_company_admin: true,
        is_super_admin: true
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
    console.log('User created with ID:', user.id);

    // Step 5: Create restaurant
    console.log('Step 5: Creating restaurant...');
    const restaurant = await prisma.restaurants.create({
      data: {
        restaurant_name: 'My Restaurant',
        company_id: company.company_id
      }
    });
    console.log('Restaurant created with ID:', restaurant.restaurant_id);

    // Step 6: Create user restaurant access
    console.log('Step 6: Creating user restaurant access...');
    const existingAccess = await prisma.user_restaurant_access.findFirst({
      where: {
        user_id: user.id,
        restaurant_id: restaurant.restaurant_id
      }
    });
    let userAccess;
    if (!existingAccess) {
      userAccess = await prisma.user_restaurant_access.create({
        data: {
          user_id: user.id,
          restaurant_id: restaurant.restaurant_id,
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
    } else {
      userAccess = existingAccess;
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user.id.toString(),
        companyId: user.company_id?.toString() || null,
        user_email: user.user_email,
        is_super_admin: user.is_super_admin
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
        company_id: user.company_id ? user.company_id.toString() : null
      },
      restaurant: {
        restaurant_id: restaurant.restaurant_id.toString(),
        restaurant_name: restaurant.restaurant_name
      },
      userAccess: userAccess ? {
        access_id: userAccess.access_id.toString(),
        user_id: userAccess.user_id.toString(),
        restaurant_id: userAccess.restaurant_id.toString(),
        // Edit permissions
        can_edit_users: userAccess.can_edit_users,
        can_edit_labor: userAccess.can_edit_labor,
        can_edit_settings: userAccess.can_edit_settings,
        can_edit_skills: userAccess.can_edit_skills,
        can_edit_termination_reasons: userAccess.can_edit_termination_reasons,
        can_edit_time_cards: userAccess.can_edit_time_cards,
        can_edit_employees: userAccess.can_edit_employees,
        can_edit_restaurants: userAccess.can_edit_restaurants,
        can_edit_restaurant_settings: userAccess.can_edit_restaurant_settings,
        can_edit_user_restaurant_settings: userAccess.can_edit_user_restaurant_settings,
        can_edit_jobs: userAccess.can_edit_jobs,
        can_edit_punch: userAccess.can_edit_punch,
        can_edit_payroll_reports: userAccess.can_edit_payroll_reports,
        can_edit_general_settings: userAccess.can_edit_general_settings,
        can_edit_audit_logs: userAccess.can_edit_audit_logs,
        // View permissions
        can_view_users: userAccess.can_view_users,
        can_view_labor: userAccess.can_view_labor,
        can_view_skills: userAccess.can_view_skills,
        can_view_termination_reasons: userAccess.can_view_termination_reasons,
        can_view_time_cards: userAccess.can_view_time_cards,
        can_view_employees: userAccess.can_view_employees,
        can_view_restaurants: userAccess.can_view_restaurants,
        can_view_restaurant_settings: userAccess.can_view_restaurant_settings,
        can_view_user_restaurant_settings: userAccess.can_view_user_restaurant_settings,
        can_view_jobs: userAccess.can_view_jobs,
        can_view_punch: userAccess.can_view_punch,
        can_view_payroll_reports: userAccess.can_view_payroll_reports,
        can_view_general_settings: userAccess.can_view_general_settings,
        can_view_audit_logs: userAccess.can_view_audit_logs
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

    // Find user
    const user = await prisma.users.findUnique({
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

    // Get user's restaurant access
    console.log('Fetching restaurant access for user ID:', user.id);
    const userAccess = await prisma.user_restaurant_access.findFirst({
      where: { user_id: user.id },
      select: {
        access_id: true,
        user_id: true,
        restaurant_id: true,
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

    // If user has restaurant access, get the restaurant details
    let restaurant = null;
    if (userAccess?.restaurant_id) {
      restaurant = await prisma.restaurants.findUnique({
        where: { restaurant_id: userAccess.restaurant_id },
        select: {
          restaurant_id: true,
          restaurant_name: true
        }
      });
    }

    // Generate JWT token
    const isAdmin = user.is_super_admin || user.is_company_admin;
    const token = jwt.sign(
      { 
        userId: user.id.toString(),
        companyId: user.company_id?.toString() || null,
        user_email: user.user_email,
        is_super_admin: user.is_super_admin
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: isAdmin ? '7d' : '24h' }
    );

    // Save token to file for cron job if admin/super admin
    if (isAdmin) {
      try {
        fs.writeFileSync('auto_token.txt', token, { encoding: 'utf8' });
        console.log('Saved 7-day admin token to auto_token.txt');
      } catch (err) {
        console.error('Failed to write auto_token.txt:', err);
      }
    }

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
      restaurant,
      userAccess: userAccess ? {
        access_id: userAccess.access_id.toString(),
        user_id: userAccess.user_id.toString(),
        restaurant_id: userAccess.restaurant_id.toString(),
        // Edit permissions
        can_edit_users: userAccess.can_edit_users,
        can_edit_labor: userAccess.can_edit_labor,
        can_edit_settings: userAccess.can_edit_settings,
        can_edit_skills: userAccess.can_edit_skills,
        can_edit_termination_reasons: userAccess.can_edit_termination_reasons,
        can_edit_time_cards: userAccess.can_edit_time_cards,
        can_edit_employees: userAccess.can_edit_employees,
        can_edit_restaurants: userAccess.can_edit_restaurants,
        can_edit_restaurant_settings: userAccess.can_edit_restaurant_settings,
        can_edit_user_restaurant_settings: userAccess.can_edit_user_restaurant_settings,
        can_edit_jobs: userAccess.can_edit_jobs,
        can_edit_punch: userAccess.can_edit_punch,
        can_edit_payroll_reports: userAccess.can_edit_payroll_reports,
        can_edit_general_settings: userAccess.can_edit_general_settings,
        can_edit_audit_logs: userAccess.can_edit_audit_logs,
        // View permissions
        can_view_users: userAccess.can_view_users,
        can_view_labor: userAccess.can_view_labor,
        can_view_skills: userAccess.can_view_skills,
        can_view_termination_reasons: userAccess.can_view_termination_reasons,
        can_view_time_cards: userAccess.can_view_time_cards,
        can_view_employees: userAccess.can_view_employees,
        can_view_restaurants: userAccess.can_view_restaurants,
        can_view_restaurant_settings: userAccess.can_view_restaurant_settings,
        can_view_user_restaurant_settings: userAccess.can_view_user_restaurant_settings,
        can_view_jobs: userAccess.can_view_jobs,
        can_view_punch: userAccess.can_view_punch,
        can_view_payroll_reports: userAccess.can_view_payroll_reports,
        can_view_general_settings: userAccess.can_view_general_settings,
        can_view_audit_logs: userAccess.can_view_audit_logs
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