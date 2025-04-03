import express, { Request, Response, NextFunction, RequestHandler } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const router = express.Router();
const prisma = new PrismaClient();

interface RegisterRequest {
  user_email: string;
  password: string;
}

interface LoginRequest {
  user_email: string;
  password: string;
}

// Register route
const registerHandler: RequestHandler<{}, any, RegisterRequest> = async (req, res, next) => {
  try {
    const { user_email, password } = req.body;

    // Check if user exists
    const existingUser = await prisma.users.findUnique({
      where: { user_email }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const password_hash = await bcrypt.hash(password, 10);

    // Create user
    const user = await prisma.users.create({
      data: {
        user_email,
        password_hash,
        address: '',
        phone: ''
      }
    });

    // Create default restaurant for user
    const restaurant = await prisma.restaurants.create({
      data: {
        user_id: user.id,
        restaurant_name: 'My Restaurant'
      }
    });

    // Create user restaurant access
    await prisma.user_restaurant_access.create({
      data: {
        user_id: user.id,
        restaurant_id: restaurant.restaurant_id,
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
      { userId: user.id.toString() },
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
      },
    });
  } catch (error) {
    next(error);
  }
};

// Login route
const loginHandler: RequestHandler<{}, any, LoginRequest> = async (req, res, next) => {
  try {
    const { user_email, password } = req.body;

    // Find user
    const user = await prisma.users.findUnique({
      where: { user_email }
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check password
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id.toString() },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id.toString(),
        user_email: user.user_email,
        address: user.address,
        phone: user.phone,
        is_super_admin: user.is_super_admin,
      },
    });
  } catch (error) {
    next(error);
  }
};

router.post('/register', registerHandler);
router.post('/login', loginHandler);

export default router; 