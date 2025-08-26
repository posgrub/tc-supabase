import express, { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { authenticateToken as authMiddleware, AuthenticatedRequest as AuthReq } from '../middleware/auth';
import { Prisma } from '@prisma/client';

const router = express.Router();

// Get all jobs for a restaurant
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
          can_view_jobs: true,
          can_edit_jobs: true,
          can_view_employees: true,
          can_edit_employees: true
        }
      });

      if (!access?.can_view_jobs && !access?.can_edit_jobs && !access?.can_view_employees && !access?.can_edit_employees) {
        return res.status(403).json({ error: 'You do not have permission to view jobs' });
      }
    }

    const jobs = await prisma.jobs.findMany({
      where: {
        restaurant_id: parseInt(restaurantId)
      },
      orderBy: {
        job_number: 'asc'
      }
    });

    // Convert BigInt to string for JSON serialization
    const serializedJobs = jobs.map(job => ({
      ...job,
      jobs_id: job.jobs_id.toString(),
      restaurant_id: job.restaurant_id.toString(),
      labor_group_number: job.labor_group_number.toString()
    }));

    res.json(serializedJobs);
  } catch (error) {
    console.error('Error fetching jobs:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update a job
router.put('/:restaurantId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const authReq = req as AuthReq;
    if (!authReq.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const { restaurantId } = req.params;
    const {
      jobs_id,
      job_number,
      labor_group_number,
      name,
      external_id,
      is_active,
      overtime_daily,
      overtime_double,
      overtime_weekly,
      overtime_consecutive_day_overtime,
      overtime_warning_hours,
      grace_periods_early_in,
      grace_periods_early_out,
      grace_periods_late_in,
      grace_periods_late_out,
      break1_duration,
      break2_duration,
      break1_required,
      break2_required,
      break1_after,
      break2_after,
      shortcut1_clock_in,
      shortcut1_clock_out,
      shortcut2_clock_in,
      shortcut2_clock_out,
      shortcut3_clock_in,
      shortcut3_clock_out,
      shortcut4_clock_in,
      shortcut4_clock_out,
      shortcut5_clock_in,
      shortcut5_clock_out,
      shortcut6_clock_in,
      shortcut6_clock_out,
      shortcut7_clock_in,
      shortcut7_clock_out,
      shortcut8_clock_in,
      shortcut8_clock_out,
      is_admin,
      is_employee
    } = req.body;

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
        select: { can_edit_labor: true }
      });

      if (!access?.can_edit_labor) {
        return res.status(403).json({ error: 'You do not have permission to update jobs' });
      }
    }

    // Get the job to verify it exists and belongs to this restaurant
    const existingJob = await prisma.jobs.findFirst({
      where: {
        jobs_id: parseInt(jobs_id),
        restaurant_id: parseInt(restaurantId)
      }
    });

    if (!existingJob) {
      return res.status(404).json({ error: 'Job not found or does not belong to this restaurant' });
    }

    // Ensure mutual exclusion: if is_admin is true, is_employee must be false and vice versa
    let finalIsAdmin = is_admin;
    let finalIsEmployee = is_employee;
    
    console.log('Original values - is_admin:', is_admin, 'is_employee:', is_employee);
    
    if (is_admin && is_employee) {
      // If both are true, default to admin job
      finalIsAdmin = true;
      finalIsEmployee = false;
      console.log('Both were true, setting admin=true, employee=false');
    } else if (!is_admin && !is_employee) {
      // If neither is selected, default to employee job
      finalIsAdmin = false;
      finalIsEmployee = true;
      console.log('Neither was selected, setting admin=false, employee=true');
    }
    
    console.log('Final values - is_admin:', finalIsAdmin, 'is_employee:', finalIsEmployee);

    // Update the job
    const updatedJob = await prisma.jobs.update({
      where: { jobs_id: parseInt(jobs_id) },
      data: {
        job_number: parseInt(job_number),
        labor_group_number: parseInt(labor_group_number),
        name,
        external_id,
        is_active,
        overtime_daily: parseFloat(overtime_daily),
        overtime_double: parseFloat(overtime_double),
        overtime_weekly: parseFloat(overtime_weekly),
        overtime_consecutive_day_overtime,
        overtime_warning_hours: parseInt(overtime_warning_hours),
        grace_periods_early_in: parseInt(grace_periods_early_in),
        grace_periods_early_out: parseInt(grace_periods_early_out),
        grace_periods_late_in: parseInt(grace_periods_late_in),
        grace_periods_late_out: parseInt(grace_periods_late_out),
        break1_duration: parseInt(break1_duration),
        break2_duration: parseInt(break2_duration),
        break1_required: parseInt(break1_required),
        break2_required: parseInt(break2_required),
        break1_after: parseInt(break1_after),
        break2_after: parseInt(break2_after),
        shortcut1_clock_in,
        shortcut1_clock_out,
        shortcut2_clock_in,
        shortcut2_clock_out,
        shortcut3_clock_in,
        shortcut3_clock_out,
        shortcut4_clock_in,
        shortcut4_clock_out,
        shortcut5_clock_in,
        shortcut5_clock_out,
        shortcut6_clock_in,
        shortcut6_clock_out,
        shortcut7_clock_in,
        shortcut7_clock_out,
        shortcut8_clock_in,
        shortcut8_clock_out,
        is_admin: finalIsAdmin,
        is_employee: finalIsEmployee
      }
    });

    // Convert BigInt to string for JSON serialization
    const serializedJob = {
      ...updatedJob,
      jobs_id: updatedJob.jobs_id.toString(),
      restaurant_id: updatedJob.restaurant_id.toString(),
      labor_group_number: updatedJob.labor_group_number.toString()
    };

    res.json(serializedJob);
  } catch (error) {
    console.error('Error updating job:', error);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        return res.status(400).json({ error: 'Job number already exists for this restaurant' });
      }
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router; 