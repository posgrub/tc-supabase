import express, { Request, Response, NextFunction, RequestHandler } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();
const prisma = new PrismaClient();

interface UpdateUserRequest {
  address?: string;
  phone?: string;
  user_email?: string;
  is_super_admin?: boolean;
}

interface CreateUserRequest {
  user_email: string;
  password_hash: string;
  address?: string;
  phone?: string;
  is_super_admin?: boolean;
}

interface AuthenticatedRequest extends Request {
  user?: {
    userId: number;
  };
}

// Get all users
const getAllUsers: RequestHandler = async (req, res, next) => {
  try {
    const users = await prisma.users.findMany({
      select: {
        id: true,
        user_id: true,
        user_email: true,
        address: true,
        phone: true,
        is_super_admin: true,
        created_at: true,
        updated_at: true
      }
    });
    res.json(users);
  } catch (error) {
    next(error);
  }
};

// Get user by ID
const getUserById: RequestHandler<{ id: string }> = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await prisma.users.findUnique({
      where: { id: parseInt(id) },
      select: {
        id: true,
        user_id: true,
        user_email: true,
        address: true,
        phone: true,
        is_super_admin: true,
        created_at: true,
        updated_at: true
      }
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json(user);
  } catch (error) {
    next(error);
  }
};

// Create user
const createUser: RequestHandler<any, any, CreateUserRequest> = async (req, res, next) => {
  try {
    const { user_email, password_hash, address, phone, is_super_admin } = req.body;

    const newUser = await prisma.users.create({
      data: {
        user_email,
        password_hash,
        address: address || '',
        phone: phone || '',
        is_super_admin: is_super_admin || false,
      },
      select: {
        id: true,
        user_id: true,
        user_email: true,
        address: true,
        phone: true,
        is_super_admin: true,
        created_at: true,
        updated_at: true
      }
    });

    res.status(201).json(newUser);
  } catch (error) {
    next(error);
  }
};

// Update user
const updateUser: RequestHandler<{ id: string }, any, UpdateUserRequest> = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { user_email, address, phone, is_super_admin } = req.body;

    const updatedUser = await prisma.users.update({
      where: { id: parseInt(id) },
      data: {
        user_email,
        address: address || undefined,
        phone: phone || undefined,
        is_super_admin,
        updated_at: new Date()
      },
      select: {
        id: true,
        user_id: true,
        user_email: true,
        address: true,
        phone: true,
        is_super_admin: true,
        created_at: true,
        updated_at: true
      }
    });

    res.json(updatedUser);
  } catch (error) {
    next(error);
  }
};

// Delete user
const deleteUser: RequestHandler<{ id: string }> = async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.users.delete({
      where: { id: parseInt(id) }
    });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

// Register routes
router.get('/', authenticateToken, getAllUsers);
router.get('/:id', authenticateToken, getUserById);
router.post('/', authenticateToken, createUser);
router.put('/:id', authenticateToken, updateUser);
router.delete('/:id', authenticateToken, deleteUser);

export default router; 