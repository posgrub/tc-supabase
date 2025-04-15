import express, { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticateToken as authMiddleware, AuthenticatedRequest as AuthReq } from '../middleware/auth';
import { Prisma } from '@prisma/client';

const router = express.Router();

// Get all restaurants for the same company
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

    // Get all restaurants from the same company using Prisma ORM
    const restaurants = await prisma.restaurants.findMany({
      where: {
        company_id: companyId
      },
      select: {
        restaurant_id: true,
        restaurant_name: true,
        created_at: true,
        updated_at: true
      },
      orderBy: { restaurant_name: 'asc' }
    });

    res.json(restaurants);
  } catch (error) {
    console.error('Error fetching restaurants:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get a single restaurant
router.get('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const userId = BigInt(authReq.user.userId);
    const restaurantId = parseInt(req.params.id, 10);

    // First get the company_id of the current user using Prisma ORM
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

    // Get the restaurant and verify it belongs to the user's company using Prisma ORM
    const restaurant = await prisma.restaurants.findFirst({
      where: {
        restaurant_id: restaurantId,
        company_id: companyId
      },
      select: {
        restaurant_id: true,
        restaurant_name: true,
        created_at: true,
        updated_at: true
      }
    });

    if (!restaurant) {
      return res.status(404).json({ error: 'Restaurant not found' });
    }

    res.json(restaurant);
  } catch (error) {
    console.error('Error fetching restaurant:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a new restaurant
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const userId = BigInt(authReq.user.userId);
    const { restaurant_name } = req.body;

    if (!restaurant_name) {
      return res.status(400).json({ error: 'Restaurant name is required' });
    }

    // First get the company_id of the current user using Prisma ORM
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

    // Create new restaurant using Prisma ORM
    const newRestaurant = await prisma.restaurants.create({
      data: {
        restaurant_name,
        company_id: companyId
      },
      select: {
        restaurant_id: true,
        restaurant_name: true,
        created_at: true,
        updated_at: true
      }
    });

    res.status(201).json(newRestaurant);
  } catch (error) {
    console.error('Error creating restaurant:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        return res.status(400).json({ error: 'Restaurant name already exists' });
      }
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete a restaurant
router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const userId = BigInt(authReq.user.userId);
    const restaurantId = parseInt(req.params.id, 10);

    // First get the company_id of the current user using Prisma ORM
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

    // Delete the restaurant only if it belongs to the user's company using Prisma ORM
    const deletedRestaurant = await prisma.restaurants.deleteMany({
      where: {
        restaurant_id: restaurantId,
        company_id: companyId
      }
    });

    if (deletedRestaurant.count === 0) {
      return res.status(404).json({ error: 'Restaurant not found or not authorized to delete' });
    }

    res.status(204).end();
  } catch (error) {
    console.error('Error deleting restaurant:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update a restaurant
router.put('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const userId = BigInt(authReq.user.userId);
    const restaurantId = parseInt(req.params.id, 10);
    const { restaurant_name } = req.body;

    if (!restaurant_name) {
      return res.status(400).json({ error: 'Restaurant name is required' });
    }

    // First get the company_id of the current user using Prisma ORM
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

    // Update the restaurant only if it belongs to the user's company using Prisma ORM
    const updatedRestaurant = await prisma.restaurants.updateMany({
      where: {
        restaurant_id: restaurantId,
        company_id: companyId
      },
      data: {
        restaurant_name,
        updated_at: new Date()
      }
    });

    if (updatedRestaurant.count === 0) {
      return res.status(404).json({ error: 'Restaurant not found or not authorized to update' });
    }

    // Get the updated restaurant
    const restaurant = await prisma.restaurants.findUnique({
      where: { restaurant_id: restaurantId },
      select: {
        restaurant_id: true,
        restaurant_name: true,
        created_at: true,
        updated_at: true
      }
    });

    res.json(restaurant);
  } catch (error) {
    console.error('Error updating restaurant:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router; 