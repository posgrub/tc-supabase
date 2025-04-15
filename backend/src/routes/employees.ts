import express, { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticateToken as authMiddleware, AuthenticatedRequest as AuthReq } from '../middleware/auth';
import { Prisma } from '@prisma/client';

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
        ...employeeData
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
    const { employee_id, ...employeeData } = req.body;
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
        select: { can_edit_employees: true }
      });

      if (!access?.can_edit_employees) {
        return res.status(403).json({ error: 'You do not have permission to update employees' });
      }
    }

    // Get the employee to verify it exists and belongs to this restaurant
    const existingEmployee = await prisma.employees.findFirst({
      where: {
        employee_id: parseInt(employee_id),
        restaurant_id: parseInt(restaurantId)
      }
    });

    if (!existingEmployee) {
      return res.status(404).json({ error: 'Employee not found or does not belong to this restaurant' });
    }

    // If access_code is provided, check if it's unique for this restaurant
    if (employeeData.access_code) {
      const existingEmployee = await prisma.employees.findFirst({
        where: {
          restaurant_id: parseInt(restaurantId),
          access_code: employeeData.access_code,
          NOT: {
            employee_id: parseInt(employee_id)
          }
        }
      });

      if (existingEmployee) {
        return res.status(400).json({ error: 'Access code already in use' });
      }
    }

    // Update the employee
    const updatedEmployee = await prisma.employees.update({
      where: { employee_id: parseInt(employee_id) },
      data: employeeData
    });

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

export default router; 