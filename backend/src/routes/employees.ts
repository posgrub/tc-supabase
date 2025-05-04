import express, { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticateToken as authMiddleware, AuthenticatedRequest as AuthReq } from '../middleware/auth';
import { Prisma, skill_level } from '@prisma/client';

const router = express.Router();

// Get all employees for a restaurant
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
        select: { can_edit_employees: true }
      });

      if (!access?.can_edit_employees) {
        return res.status(403).json({ error: 'You do not have permission to view employees' });
      }
    }

    const employees = await prisma.employees.findMany({
      where: {
        restaurant_id: parseInt(restaurantId)
      },
      orderBy: {
        last_name: 'asc'
      }
    });

    // Convert BigInt to string for JSON serialization
    const serializedEmployees = employees.map(employee => ({
      ...employee,
      employee_id: employee.employee_id.toString(),
      restaurant_id: employee.restaurant_id.toString()
    }));

    res.json(serializedEmployees);
  } catch (error) {
    console.error('Error fetching employees:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a new employee
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { restaurant_id, ...employeeData } = req.body;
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
        select: { can_edit_employees: true }
      });

      if (!access?.can_edit_employees) {
        return res.status(403).json({ error: 'You do not have permission to create employees' });
      }
    }

    // Validate required fields
    if (!employeeData.first_name || !employeeData.last_name || !employeeData.job1) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // If access_code is provided, check if it's unique for this restaurant
    if (employeeData.access_code) {
      const existingEmployee = await prisma.employees.findFirst({
        where: {
          restaurant_id: parseInt(restaurant_id),
          access_code: employeeData.access_code
        }
      });

      if (existingEmployee) {
        return res.status(400).json({ error: 'Access code already in use' });
      }
    }

    const newEmployee = await prisma.employees.create({
      data: {
        restaurant_id: parseInt(restaurant_id),
        ...employeeData,
        level1: skill_level.LEVEL_0,
        level2: skill_level.LEVEL_0,
        level3: skill_level.LEVEL_0,
        level4: skill_level.LEVEL_0,
        level5: skill_level.LEVEL_0,
        level6: skill_level.LEVEL_0,
        level7: skill_level.LEVEL_0,
        level8: skill_level.LEVEL_0,
        level9: skill_level.LEVEL_0,
        level10: skill_level.LEVEL_0,
        level11: skill_level.LEVEL_0,
        level12: skill_level.LEVEL_0,
        level13: skill_level.LEVEL_0,
        level14: skill_level.LEVEL_0,
        level15: skill_level.LEVEL_0,
        level16: skill_level.LEVEL_0,
        level17: skill_level.LEVEL_0,
        level18: skill_level.LEVEL_0,
        level19: skill_level.LEVEL_0,
        level20: skill_level.LEVEL_0
      }
    });

    // Convert BigInt to string for JSON serialization
    const serializedEmployee = {
      ...newEmployee,
      employee_id: newEmployee.employee_id.toString(),
      restaurant_id: newEmployee.restaurant_id.toString()
    };

    res.status(201).json(serializedEmployee);
  } catch (error) {
    console.error('Error creating employee:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        return res.status(400).json({ error: 'Access code already in use' });
      }
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update an employee
router.put('/:restaurantId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { restaurantId } = req.params;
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
        select: { can_edit_employees: true }
      });

      if (!access?.can_edit_employees) {
        return res.status(403).json({ error: 'You do not have permission to update employees' });
      }
    }

    // Get the employee to verify it exists and belongs to this restaurant
    const existingEmployee = await prisma.employees.findFirst({
      where: {
        restaurant_id: parseInt(restaurantId)
      }
    });

    if (!existingEmployee) {
      return res.status(404).json({ error: 'Employee not found or does not belong to this restaurant' });
    }

    // If access_code is provided, check if it's unique for this restaurant
    if (req.body.access_code) {
      const existingEmployee = await prisma.employees.findFirst({
        where: {
          restaurant_id: parseInt(restaurantId),
          access_code: req.body.access_code,
          NOT: {
            employee_id: parseInt(req.body.employee_id)
          }
        }
      });

      if (existingEmployee) {
        return res.status(400).json({ error: 'Access code already in use' });
      }
    }

    // Log the incoming data
    console.log('Incoming update data:', req.body);
    
    // Extract employee_id and skill levels from the request body
    const { 
      employee_id, 
      level1, level2, level3, level4, level5,
      level6, level7, level8, level9, level10,
      level11, level12, level13, level14, level15,
      level16, level17, level18, level19, level20,
      ...otherData 
    } = req.body;

    // Create the update data
    const updateData = {
      ...otherData,
      // Convert skill levels to proper enum values
      level1: convertToSkillLevel(level1),
      level2: convertToSkillLevel(level2),
      level3: convertToSkillLevel(level3),
      level4: convertToSkillLevel(level4),
      level5: convertToSkillLevel(level5),
      level6: convertToSkillLevel(level6),
      level7: convertToSkillLevel(level7),
      level8: convertToSkillLevel(level8),
      level9: convertToSkillLevel(level9),
      level10: convertToSkillLevel(level10),
      level11: convertToSkillLevel(level11),
      level12: convertToSkillLevel(level12),
      level13: convertToSkillLevel(level13),
      level14: convertToSkillLevel(level14),
      level15: convertToSkillLevel(level15),
      level16: convertToSkillLevel(level16),
      level17: convertToSkillLevel(level17),
      level18: convertToSkillLevel(level18),
      level19: convertToSkillLevel(level19),
      level20: convertToSkillLevel(level20),
    };
    
    console.log('Update data being sent to database:', updateData);

    // Update the employee
    const updatedEmployee = await prisma.employees.update({
      where: { 
        employee_id: parseInt(employee_id)
      },
      data: updateData
    });

    // Log the response before sending
    console.log('Database response:', updatedEmployee);

    // Convert BigInt to string for JSON serialization
    const serializedEmployee = {
      ...updatedEmployee,
      employee_id: updatedEmployee.employee_id.toString(),
      restaurant_id: updatedEmployee.restaurant_id.toString()
    };

    res.json(serializedEmployee);
  } catch (error) {
    console.error('Error updating employee:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        return res.status(400).json({ error: 'Access code already in use' });
      }
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add DELETE /:id route for deleting an employee
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { id } = req.params;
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

    // Get the employee to verify it exists and belongs to this company
    const employee = await prisma.employees.findUnique({
      where: { employee_id: parseInt(id) }
    });

    if (!employee) {
      return res.status(404).json({ error: 'Employee not found' });
    }

    // Optionally: check permissions here (can_edit_employees, etc.)

    // Hard delete the employee
    await prisma.employees.delete({
      where: { employee_id: parseInt(id) }
    });

    res.status(204).end();
  } catch (error) {
    console.error('Error deleting employee:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update the convertToSkillLevel function
const convertToSkillLevel = (level: string): skill_level => {
  console.log('Converting skill level:', level); // Add logging

  // Handle "LEVEL_X" format
  if (level?.startsWith('LEVEL_')) {
    return level as skill_level;
  }

  // Create a mapping object
  const skillLevelMap: { [key: string]: skill_level } = {
    'Zero': 'LEVEL_0' as skill_level,
    'One': 'LEVEL_1' as skill_level,
    'Two': 'LEVEL_2' as skill_level,
    'Three': 'LEVEL_3' as skill_level,
    'Four': 'LEVEL_4' as skill_level,
    'Five': 'LEVEL_5' as skill_level,
    'Six': 'LEVEL_6' as skill_level,
    'Seven': 'LEVEL_7' as skill_level,
    'Eight': 'LEVEL_8' as skill_level,
    'Nine': 'LEVEL_9' as skill_level,
    'Ten': 'LEVEL_10' as skill_level,
    '0': 'LEVEL_0' as skill_level,
    '1': 'LEVEL_1' as skill_level,
    '2': 'LEVEL_2' as skill_level,
    '3': 'LEVEL_3' as skill_level,
    '4': 'LEVEL_4' as skill_level,
    '5': 'LEVEL_5' as skill_level,
    '6': 'LEVEL_6' as skill_level,
    '7': 'LEVEL_7' as skill_level,
    '8': 'LEVEL_8' as skill_level,
    '9': 'LEVEL_9' as skill_level,
    '10': 'LEVEL_10' as skill_level,
  };

  const result = skillLevelMap[level] || 'LEVEL_0' as skill_level;
  console.log('Converted to:', result); // Add logging
  return result;
};

export default router; 