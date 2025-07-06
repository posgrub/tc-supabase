import express, { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticateToken as authMiddleware, AuthenticatedRequest as AuthReq } from '../middleware/auth';
import { Prisma } from '@prisma/client';

const router = express.Router();

// Get all skills for a restaurant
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
          can_view_skills: true,
          can_edit_skills: true,
          can_view_employees: true,
          can_edit_employees: true
        }
      });

      if (!access?.can_view_skills && !access?.can_edit_skills && !access?.can_view_employees && !access?.can_edit_employees) {
        return res.status(403).json({ error: 'You do not have permission to view skills' });
      }
    }

    const skills = await prisma.skills.findMany({
      where: {
        restaurant_id: parseInt(restaurantId)
      },
      orderBy: {
        skill_number: 'asc'
      }
    });

    // Convert BigInt to string for JSON serialization
    const serializedSkills = skills.map(skill => ({
      ...skill,
      id: skill.id.toString(),
      restaurant_id: skill.restaurant_id.toString()
    }));

    res.json(serializedSkills);
  } catch (error) {
    console.error('Error fetching skills:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update a skill
router.put('/:restaurantId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { restaurantId } = req.params;
    const { id, name, skill_number, code } = req.body;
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
        select: { can_edit_skills: true }
      });

      if (!access?.can_edit_skills) {
        return res.status(403).json({ error: 'You do not have permission to update skills' });
      }
    }

    // Get the skill to verify it exists and belongs to this restaurant
    const existingSkill = await prisma.skills.findFirst({
      where: {
        id: parseInt(id),
        restaurant_id: parseInt(restaurantId)
      }
    });

    if (!existingSkill) {
      return res.status(404).json({ error: 'Skill not found or does not belong to this restaurant' });
    }

    // Update the skill
    const updatedSkill = await prisma.skills.update({
      where: { id: parseInt(id) },
      data: {
        name,
        skill_number: Number(skill_number),
        code
      }
    });

    // Convert BigInt to string for JSON serialization
    const serializedSkill = {
      ...updatedSkill,
      id: updatedSkill.id.toString(),
      restaurant_id: updatedSkill.restaurant_id.toString()
    };

    res.json(serializedSkill);
  } catch (error) {
    console.error('Error updating skill:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        return res.status(400).json({ error: 'Skill number already exists for this restaurant' });
      }
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router; 