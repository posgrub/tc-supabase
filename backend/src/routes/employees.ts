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
        select: { 
          can_view_employees: true,
          can_edit_employees: true 
        }
      });

      if (!access?.can_view_employees && !access?.can_edit_employees) {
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

    // Fetch restaurant settings for id1_mandatory
    const settings = await prisma.restaurant_settings.findFirst({
      where: { restaurant_id: parseInt(restaurant_id) }
    });
    if (settings?.id1_mandatory) {
      if (!employeeData.id1 || !employeeData.id2) {
        return res.status(400).json({ error: 'ID1 and ID2 are required (ID Mandatory is enabled in settings)' });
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
        level1: skill_level.Zero,
        level2: skill_level.Zero,
        level3: skill_level.Zero,
        level4: skill_level.Zero,
        level5: skill_level.Zero,
        level6: skill_level.Zero,
        level7: skill_level.Zero,
        level8: skill_level.Zero,
        level9: skill_level.Zero,
        level10: skill_level.Zero,
        level11: skill_level.Zero,
        level12: skill_level.Zero,
        level13: skill_level.Zero,
        level14: skill_level.Zero,
        level15: skill_level.Zero,
        level16: skill_level.Zero,
        level17: skill_level.Zero,
        level18: skill_level.Zero,
        level19: skill_level.Zero,
        level20: skill_level.Zero
      }
    });

    // Convert BigInt to string for JSON serialization
    const serializedEmployee = {
      ...newEmployee,
      employee_id: newEmployee.employee_id.toString(),
      restaurant_id: newEmployee.restaurant_id.toString()
    };

    // Log the employee creation
    try {
      const employeeData = {
        first_name: newEmployee.first_name,
        last_name: newEmployee.last_name,
        nickname: newEmployee.nickname,
        access_code: newEmployee.access_code,
        id1: newEmployee.id1,
        id2: newEmployee.id2,
        status: newEmployee.status,
        language_status: newEmployee.language_status,
        w4_status: newEmployee.w4_status,
        hire_date: newEmployee.hire_date,
        birth_date: newEmployee.birth_date,
        job1: newEmployee.job1,
        job2: newEmployee.job2,
        job3: newEmployee.job3,
        job4: newEmployee.job4,
        job5: newEmployee.job5,
        job6: newEmployee.job6,
        pay_rate1: newEmployee.pay_rate1,
        pay_rate2: newEmployee.pay_rate2,
        pay_rate3: newEmployee.pay_rate3,
        pay_rate4: newEmployee.pay_rate4,
        pay_rate5: newEmployee.pay_rate5,
        pay_rate6: newEmployee.pay_rate6,
        address: newEmployee.address,
        city: newEmployee.city,
        state: newEmployee.state,
        zip_code: newEmployee.zip_code,
        phone1: newEmployee.phone1,
        phone2: newEmployee.phone2,
        email_address: newEmployee.email_address,
        emergency_contact: newEmployee.emergency_contact
      };
      
      await prisma.$executeRawUnsafe(`
        SELECT log_employee_creation(
          ${userId},
          ${newEmployee.employee_id},
          ${parseInt(restaurant_id)},
          '${JSON.stringify(employeeData)}'::jsonb,
          '${req.ip || ''}',
          '${req.get('User-Agent') || ''}'
        )
      `);
    } catch (logError) {
      console.error('Error logging employee creation:', logError);
      // Don't fail the request if logging fails
    }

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

    // Fetch restaurant settings for id1_mandatory
    const settings = await prisma.restaurant_settings.findFirst({
      where: { restaurant_id: parseInt(restaurantId) }
    });
    if (settings?.id1_mandatory) {
      if (!req.body.id1 || !req.body.id2) {
        return res.status(400).json({ error: 'ID1 and ID2 are required (ID Mandatory is enabled in settings)' });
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
    const num = level.replace('LEVEL_', '');
    switch (num) {
      case '0': return 'Zero';
      case '1': return 'One';
      case '2': return 'Two';
      case '3': return 'Three';
      case '4': return 'Four';
      case '5': return 'Five';
      case '6': return 'Six';
      case '7': return 'Seven';
      case '8': return 'Eight';
      case '9': return 'Nine';
      case '10': return 'Ten';
      default: return 'Zero';
    }
  }

  // Create a mapping object
  const skillLevelMap: { [key: string]: skill_level } = {
    'Zero': 'Zero',
    'One': 'One',
    'Two': 'Two',
    'Three': 'Three',
    'Four': 'Four',
    'Five': 'Five',
    'Six': 'Six',
    'Seven': 'Seven',
    'Eight': 'Eight',
    'Nine': 'Nine',
    'Ten': 'Ten',
    '0': 'Zero',
    '1': 'One',
    '2': 'Two',
    '3': 'Three',
    '4': 'Four',
    '5': 'Five',
    '6': 'Six',
    '7': 'Seven',
    '8': 'Eight',
    '9': 'Nine',
    '10': 'Ten',
  };

  const result = skillLevelMap[level] || 'Zero';
  console.log('Converted to:', result); // Add logging
  return result;
};

export default router; 