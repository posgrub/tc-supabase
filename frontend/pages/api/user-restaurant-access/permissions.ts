import { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '../../../lib/prisma';
import { authMiddleware } from '../../../lib/auth';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Apply auth middleware
    await authMiddleware(req, res);

    const { userId, restaurantId, permissions } = req.body;

    // Update permissions in the database
    const updated = await prisma.userRestaurantAccess.update({
      where: {
        user_id_restaurant_id: {
          user_id: parseInt(userId),
          restaurant_id: parseInt(restaurantId)
        }
      },
      data: {
        can_edit_users: permissions.can_edit_users,
        can_edit_labor: permissions.can_edit_labor,
        can_edit_settings: permissions.can_edit_settings,
        can_edit_skills: permissions.can_edit_skills,
        can_edit_termination_reasons: permissions.can_edit_termination_reasons,
        can_edit_time_cards: permissions.can_edit_time_cards,
        can_edit_employees: permissions.can_edit_employees
      }
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating permissions:', error);
    res.status(500).json({ error: 'Failed to update permissions' });
  }
} 