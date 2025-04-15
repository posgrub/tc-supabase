import express, { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticateToken as authMiddleware, AuthenticatedRequest as AuthReq } from '../middleware/auth';
import { Prisma } from '@prisma/client';

const router = express.Router();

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
      include: {
        company: {
          select: { company_id: true }
        }
      }
    });

    if (!currentUser?.company?.company_id) {
      return res.status(404).json({ error: 'User not found or not associated with a company' });
    }

    const companyId = currentUser.company.company_id;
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
        select: { can_edit_settings: true }
      });

      if (!access?.can_edit_settings) {
        return res.status(403).json({ error: 'You do not have permission to view restaurant settings' });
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

    res.json(settings);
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
      include: {
        company: {
          select: { company_id: true }
        }
      }
    });

    if (!currentUser?.company?.company_id) {
      return res.status(404).json({ error: 'User not found or not associated with a company' });
    }

    const companyId = currentUser.company.company_id;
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
        select: { can_edit_settings: true }
      });

      if (!access?.can_edit_settings) {
        return res.status(403).json({ error: 'You do not have permission to edit restaurant settings' });
      }
    }

    // Remove read-only fields
    delete settings.restaurant_settings_id;
    delete settings.restaurant_id;
    delete settings.created_at;
    delete settings.updated_at;

    // Convert date strings to Date objects if they exist
    if (settings.continuous_start_date) {
      settings.continuous_start_date = new Date(settings.continuous_start_date);
    }

    // Update restaurant settings using Prisma ORM
    const result = await prisma.restaurant_settings.update({
      where: {
        restaurant_id: parseInt(restaurantId)
      },
      data: settings
    });

    res.json(result);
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