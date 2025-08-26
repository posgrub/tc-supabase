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

    // Get all user restaurant access records for the company using Prisma ORM
    const accessList = await prisma.user_restaurant_access.findMany({
      where: {
        restaurants: {
          company_id: companyId
        }
      },
      include: {
        users: {
          select: {
            user_email: true
          }
        },
        restaurants: {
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
    const permissions = req.body;

    // Define type for permissions
    type PermissionKey = keyof typeof permissions;
    type PermissionPair = [PermissionKey, PermissionKey];

    // Filter out any undefined or null values
    const validPermissions = Object.fromEntries(
      Object.entries(permissions).filter(([_, value]) => value !== undefined && value !== null)
    ) as Record<PermissionKey, boolean>;

    // All permission fields that exist in the database
    const allPermissionFields = [
      'can_edit_users',
      'can_edit_labor',
      'can_edit_settings',
      'can_edit_skills',
      'can_edit_termination_reasons',
      'can_edit_time_cards',
      'can_edit_employees',
      'can_view_users',
      'can_view_labor',
      'can_view_skills',
      'can_view_termination_reasons',
      'can_view_time_cards',
      'can_view_employees',
      'can_view_restaurants',
      'can_view_restaurant_settings',
      'can_view_user_restaurant_settings',
      'can_view_jobs',
      'can_view_punch',
      'can_view_payroll_reports',
      'can_view_general_settings',
      'can_view_audit_logs',
      'can_edit_restaurants',
      'can_edit_restaurant_settings',
      'can_edit_user_restaurant_settings',
      'can_edit_jobs',
      'can_edit_punch',
      'can_edit_payroll_reports',
      'can_edit_general_settings',
      'can_edit_audit_logs'
    ] as const;

    // Get existing permissions
    const existingAccess = await prisma.user_restaurant_access.findUnique({
      where: { access_id: parseInt(id) }
    });

    if (!existingAccess) {
      return res.status(404).json({ error: 'Access record not found' });
    }

    // Get the user associated with this access record
    const user = await prisma.users.findUnique({
      where: { id: existingAccess.user_id }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // If user is super admin, ensure all permissions are true
    if (user.is_super_admin) {
      const finalUpdateData = Object.fromEntries(allPermissionFields.map(field => [field, true]));
      const updatedAccess = await prisma.user_restaurant_access.update({
        where: { access_id: parseInt(id) },
        data: finalUpdateData
      });
      return res.json(serializeAccessRecord(updatedAccess));
    }

    // Define permission pairs (view -> edit)
    const permissionPairs: PermissionPair[] = [
      ['can_view_users', 'can_edit_users'],
      ['can_view_labor', 'can_edit_labor'],
      ['can_view_skills', 'can_edit_skills'],
      ['can_view_termination_reasons', 'can_edit_termination_reasons'],
      ['can_view_time_cards', 'can_edit_time_cards'],
      ['can_view_employees', 'can_edit_employees'],
      ['can_view_restaurants', 'can_edit_restaurants'],
      ['can_view_restaurant_settings', 'can_edit_restaurant_settings'],
      ['can_view_user_restaurant_settings', 'can_edit_user_restaurant_settings'],
      ['can_view_jobs', 'can_edit_jobs'],
      ['can_view_punch', 'can_edit_punch'],
      ['can_view_payroll_reports', 'can_edit_payroll_reports'],
      ['can_view_general_settings', 'can_edit_general_settings'],
      ['can_view_audit_logs', 'can_edit_audit_logs']
    ];

    // Enforce hierarchical permissions
    let finalPermissions = { ...validPermissions };

    // For each permission pair, enforce the hierarchy
    permissionPairs.forEach(([viewPerm, editPerm]) => {
      // If view permission is being turned off, also turn off edit permission
      if (finalPermissions[viewPerm] === false) {
        finalPermissions[editPerm] = false;
      }
      
      // If edit permission is being turned on, ensure view permission is also on
      if (finalPermissions[editPerm] === true) {
        finalPermissions[viewPerm] = true;
      }
      
      // If view permission is not present but edit is true, ensure view is true
      if (finalPermissions[editPerm] === true && !(viewPerm in finalPermissions)) {
        finalPermissions[viewPerm] = true;
      }
      
      // If edit permission is not present but view is false, ensure edit is false
      if (finalPermissions[viewPerm] === false && !(editPerm in finalPermissions)) {
        finalPermissions[editPerm] = false;
      }
    });

    // If granting employee access, ensure all necessary related permissions are granted
    if (finalPermissions.can_view_employees === true || finalPermissions.can_edit_employees === true) {
      // Add required view permissions for employee management
      finalPermissions.can_view_jobs = true;
      finalPermissions.can_view_skills = true;
      finalPermissions.can_view_labor = true;
      finalPermissions.can_view_termination_reasons = true;
      
      // If edit access is granted, add required edit permissions
      if (finalPermissions.can_edit_employees === true) {
        finalPermissions.can_edit_jobs = true;
        finalPermissions.can_edit_skills = true;
        finalPermissions.can_edit_labor = true;
        finalPermissions.can_edit_termination_reasons = true;
      }
    }

    const updateData = Object.fromEntries(
      Object.entries(finalPermissions).filter(([key]) => allPermissionFields.includes(key as typeof allPermissionFields[number]))
    );

    const updatedAccess = await prisma.user_restaurant_access.update({
      where: { access_id: parseInt(id) },
      data: updateData
    });

    res.json(serializeAccessRecord(updatedAccess));
  } catch (err) {
    console.error('Error updating user restaurant access:', err);
    res.status(500).json({ error: 'Failed to update user restaurant access' });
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

    const { user_id, restaurant_id, ...permissions } = req.body;

    if (!user_id || !restaurant_id) {
      return res.status(400).json({ error: 'User ID and Restaurant ID are required' });
    }

    // Check if user exists and get their super admin status
    const user = await prisma.users.findUnique({
      where: { id: BigInt(user_id) }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Prepare initial permissions with all fields explicitly set to false
    let accessPermissions = {
      // Edit permissions
      can_edit_users: false,
      can_edit_labor: false,
      can_edit_settings: false,
      can_edit_skills: false,
      can_edit_termination_reasons: false,
      can_edit_time_cards: false,
      can_edit_employees: false,
      can_edit_restaurants: false,
      can_edit_restaurant_settings: false,
      can_edit_user_restaurant_settings: false,
      can_edit_jobs: false,
      can_edit_punch: false,
      can_edit_payroll_reports: false,
      can_edit_general_settings: false,
      can_edit_audit_logs: false,
      // View permissions
      can_view_users: false,
      can_view_labor: false,
      can_view_skills: false,
      can_view_termination_reasons: false,
      can_view_time_cards: false,
      can_view_employees: false,
      can_view_restaurants: false,
      can_view_restaurant_settings: false,
      can_view_user_restaurant_settings: false,
      can_view_jobs: false,
      can_view_punch: false,
      can_view_payroll_reports: false,
      can_view_general_settings: false,
      can_view_audit_logs: false,
      ...permissions
    };

    // If user is super admin, grant all permissions
    if (user.is_super_admin) {
      accessPermissions = Object.fromEntries(
        Object.keys(accessPermissions).map(key => [key, true])
      );
    }
    // If not super admin, enforce view permission hierarchy
    else {
      // For each edit permission, ensure the corresponding view permission is set
      if (accessPermissions.can_edit_users) accessPermissions.can_view_users = true;
      if (accessPermissions.can_edit_labor) accessPermissions.can_view_labor = true;
      if (accessPermissions.can_edit_skills) accessPermissions.can_view_skills = true;
      if (accessPermissions.can_edit_termination_reasons) accessPermissions.can_view_termination_reasons = true;
      if (accessPermissions.can_edit_time_cards) accessPermissions.can_view_time_cards = true;
      if (accessPermissions.can_edit_employees) accessPermissions.can_view_employees = true;
      if (accessPermissions.can_edit_restaurants) accessPermissions.can_view_restaurants = true;
      if (accessPermissions.can_edit_restaurant_settings) accessPermissions.can_view_restaurant_settings = true;
      if (accessPermissions.can_edit_user_restaurant_settings) accessPermissions.can_view_user_restaurant_settings = true;
      if (accessPermissions.can_edit_jobs) accessPermissions.can_view_jobs = true;
      if (accessPermissions.can_edit_punch) accessPermissions.can_view_punch = true;
      if (accessPermissions.can_edit_payroll_reports) accessPermissions.can_view_payroll_reports = true;
      if (accessPermissions.can_edit_general_settings) accessPermissions.can_view_general_settings = true;
      if (accessPermissions.can_edit_audit_logs) accessPermissions.can_view_audit_logs = true;
    }

    const newAccess = await prisma.user_restaurant_access.create({
      data: {
        user_id: BigInt(user_id),
        restaurant_id: parseInt(restaurant_id),
        ...accessPermissions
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

    res.json(serializeAccessRecord(newAccess));
  } catch (err) {
    console.error('Error creating user restaurant access:', err);
    res.status(500).json({ error: 'Failed to create user restaurant access' });
  }
});

export default router; 