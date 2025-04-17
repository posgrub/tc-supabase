import express, { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticateToken as authMiddleware, AuthenticatedRequest as AuthReq } from '../middleware/auth';
import { Prisma } from '@prisma/client';

const router = express.Router();

// Helper function to serialize BigInt values
const serializeAccessRecord = (record: any) => ({
  ...record,
  access_id: record.access_id.toString(),
  user_id: record.user_id.toString(),
  restaurant_id: record.restaurant_id.toString()
});

// Get all user restaurant access records
router.get('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const userId = BigInt(authReq.user.userId);

    // Get the company_id of the current user using Prisma ORM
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

    // Get all user restaurant access records for the company using Prisma ORM
    const accessList = await prisma.user_restaurant_access.findMany({
      where: {
        restaurant: {
          company_id: companyId
        }
      },
      include: {
        user: {
          select: {
            user_email: true
          }
        },
        restaurant: {
          select: {
            restaurant_name: true
          }
        }
      }
    });

    // Serialize BigInt values
    const serializedAccessList = accessList.map(serializeAccessRecord);

    res.json(serializedAccessList);
  } catch (error) {
    console.error('Error fetching user restaurant access:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update a user restaurant access record
router.put('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { id } = req.params;
    const { ...permissions } = req.body;

    const existingAccess = await prisma.user_restaurant_access.findUnique({
      where: { access_id: parseInt(id) }
    });

    if (!existingAccess) {
      return res.status(404).json({ error: 'Access record not found' });
    }

    const updatedAccess = await prisma.user_restaurant_access.update({
      where: { access_id: parseInt(id) },
      data: permissions,
      include: {
        user: {
          select: {
            user_email: true
          }
        },
        restaurant: {
          select: {
            restaurant_name: true
          }
        }
      }
    });

    const serializedResponse = serializeAccessRecord(updatedAccess);
    res.json(serializedResponse);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return res.status(404).json({ error: 'Access record not found' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete a user restaurant access record
router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { id } = req.params;

    const existingAccess = await prisma.user_restaurant_access.findUnique({
      where: { access_id: parseInt(id) }
    });

    if (!existingAccess) {
      return res.status(404).json({ error: 'Access record not found' });
    }

    await prisma.user_restaurant_access.delete({
      where: { access_id: parseInt(id) }
    });

    res.status(204).end();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return res.status(404).json({ error: 'Access record not found' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a new user restaurant access record
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { user_id, restaurant_id } = req.body;

    if (!user_id || !restaurant_id) {
      return res.status(400).json({ error: 'User ID and Restaurant ID are required' });
    }

    const newAccess = await prisma.user_restaurant_access.create({
      data: {
        user_id: BigInt(user_id),
        restaurant_id: parseInt(restaurant_id),
        can_edit_users: true,
        can_edit_labor: true,
        can_edit_settings: true,
        can_edit_skills: true,
        can_edit_termination_reasons: true,
        can_edit_time_cards: true,
        can_edit_employees: true
      },
      include: {
        user: {
          select: {
            user_email: true
          }
        },
        restaurant: {
          select: {
            restaurant_name: true
          }
        }
      }
    });

    const serializedResponse = serializeAccessRecord(newAccess);
    res.status(201).json(serializedResponse);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return res.status(400).json({ error: 'Access record already exists' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router; 