import express, { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticateToken as authMiddleware, AuthenticatedRequest as AuthReq } from '../middleware/auth';
import { Prisma } from '@prisma/client';

const router = express.Router();

// Get all labor groups for a restaurant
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
        select: { can_edit_labor: true }
      });

      if (!access?.can_edit_labor) {
        return res.status(403).json({ error: 'You do not have permission to view labor groups' });
      }
    }

    const laborGroups = await prisma.labor_groups.findMany({
      where: {
        restaurant_id: parseInt(restaurantId)
      },
      orderBy: {
        name: 'asc'
      }
    });

    // Convert BigInt to string for JSON serialization
    const serializedGroups = laborGroups.map(group => ({
      ...group,
      id: group.id.toString(),
      restaurant_id: group.restaurant_id.toString()
    }));

    res.json(serializedGroups);
  } catch (error) {
    console.error('Error fetching labor groups:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a new labor group
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { name, labor_group_number, restaurant_id } = req.body;
    const userId = BigInt(authReq.user.userId);

    // Get user details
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

    // Verify restaurant belongs to user's company
    const restaurant = await prisma.restaurants.findFirst({
      where: {
        restaurant_id: parseInt(restaurant_id),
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
          restaurant_id: parseInt(restaurant_id)
        },
        select: { can_edit_labor: true }
      });

      if (!access?.can_edit_labor) {
        return res.status(403).json({ error: 'You do not have permission to create labor groups' });
      }
    }

    const laborGroup = await prisma.labor_groups.create({
      data: {
        name,
        labor_group_number: Number(labor_group_number),
        restaurant_id: parseInt(restaurant_id)
      }
    });

    // Convert BigInt to string for JSON serialization
    const serializedGroup = {
      ...laborGroup,
      id: laborGroup.id.toString(),
      restaurant_id: laborGroup.restaurant_id.toString()
    };

    res.status(201).json(serializedGroup);
  } catch (error) {
    console.error('Error creating labor group:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        return res.status(400).json({ error: 'Labor group number already exists for this restaurant' });
      }
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update a labor group
router.put('/:restaurantId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { restaurantId } = req.params;
    const { id, name, labor_group_number } = req.body;
    const userId = BigInt(authReq.user.userId);

    // Get user details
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
        select: { can_edit_labor: true }
      });

      if (!access?.can_edit_labor) {
        return res.status(403).json({ error: 'You do not have permission to update labor groups' });
      }
    }

    // Get the labor group to verify it exists and belongs to this restaurant
    const existingGroup = await prisma.labor_groups.findFirst({
      where: {
        id: parseInt(id),
        restaurant_id: parseInt(restaurantId)
      }
    });

    if (!existingGroup) {
      return res.status(404).json({ error: 'Labor group not found or does not belong to this restaurant' });
    }

    // Update the labor group
    const updatedGroup = await prisma.labor_groups.update({
      where: { id: parseInt(id) },
      data: {
        name,
        labor_group_number: Number(labor_group_number)
      }
    });

    // Convert BigInt to string for JSON serialization
    const serializedGroup = {
      ...updatedGroup,
      id: updatedGroup.id.toString(),
      restaurant_id: updatedGroup.restaurant_id.toString()
    };

    res.json(serializedGroup);
  } catch (error) {
    console.error('Error updating labor group:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        return res.status(400).json({ error: 'Labor group number already exists for this restaurant' });
      }
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router; 