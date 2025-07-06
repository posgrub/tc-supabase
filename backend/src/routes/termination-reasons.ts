import express, { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticateToken as authMiddleware, AuthenticatedRequest as AuthReq } from '../middleware/auth';
import { Prisma } from '@prisma/client';

const router = express.Router();

// Get all termination reasons for a restaurant
router.get('/:restaurantId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { restaurantId } = req.params;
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
        select: { 
          can_view_termination_reasons: true,
          can_edit_termination_reasons: true,
          can_view_employees: true,
          can_edit_employees: true
        }
      });

      if (!access?.can_view_termination_reasons && !access?.can_edit_termination_reasons && !access?.can_view_employees && !access?.can_edit_employees) {
        return res.status(403).json({ error: 'You do not have permission to view termination reasons' });
      }
    }

    const terminationReasons = await prisma.termination_reasons.findMany({
      where: {
        restaurant_id: parseInt(restaurantId)
      },
      orderBy: {
        termination_reason_number: 'asc'
      }
    });

    // Convert BigInt to string for JSON serialization
    const serializedReasons = terminationReasons.map(reason => ({
      ...reason,
      termination_reasons_id: reason.termination_reasons_id.toString(),
      restaurant_id: reason.restaurant_id.toString()
    }));

    res.json(serializedReasons);
  } catch (error) {
    console.error('Error fetching termination reasons:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update a termination reason
router.put('/:restaurantId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { restaurantId } = req.params;
    const { termination_reasons_id, termination_reason_number, name, reason } = req.body;
    const userId = BigInt(authReq.user.userId);

    // Get user details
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

    // If not super admin, check permissions
    if (!isSuperAdmin) {
      const access = await prisma.user_restaurant_access.findFirst({
        where: {
          user_id: userId,
          restaurant_id: parseInt(restaurantId)
        },
        select: { can_edit_termination_reasons: true }
      });

      if (!access?.can_edit_termination_reasons) {
        return res.status(403).json({ error: 'You do not have permission to update termination reasons' });
      }
    }

    // Validate required fields
    if (!termination_reasons_id || !termination_reason_number || !name || !reason) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Get the termination reason to verify it exists and belongs to this restaurant
    const existingReason = await prisma.termination_reasons.findFirst({
      where: {
        termination_reasons_id: parseInt(termination_reasons_id),
        restaurant_id: parseInt(restaurantId)
      }
    });

    if (!existingReason) {
      return res.status(404).json({ error: 'Termination reason not found or does not belong to this restaurant' });
    }

    // Update the termination reason
    const updatedReason = await prisma.termination_reasons.update({
      where: { termination_reasons_id: parseInt(termination_reasons_id) },
      data: {
        termination_reason_number: parseInt(termination_reason_number),
        name,
        reason
      }
    });

    // Convert BigInt to string for JSON serialization
    const serializedReason = {
      ...updatedReason,
      termination_reasons_id: updatedReason.termination_reasons_id.toString(),
      restaurant_id: updatedReason.restaurant_id.toString()
    };

    res.json(serializedReason);
  } catch (error) {
    console.error('Error updating termination reason:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        return res.status(400).json({ error: 'Termination reason number already exists for this restaurant' });
      }
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router; 