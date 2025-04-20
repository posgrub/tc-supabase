import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken } from '../middleware/auth';
import { z } from 'zod';

const router = express.Router();
const prisma = new PrismaClient();

// Schema for validating time card data
const timeCardSchema = z.object({
  restaurant_id: z.number(),
  owner_id: z.number(),
  jobs_id: z.number(),
  pay_rate: z.number(),
  time_in: z.string(),
  time_out: z.string().optional(),
  break1_time_in: z.string().optional(),
  break1_time_out: z.string().optional(),
  break2_time_in: z.string().optional(),
  break2_time_out: z.string().optional(),
  adjustment1: z.number().optional(),
  adjustment2: z.number().optional(),
  adjustment3: z.number().optional(),
  adjustment4: z.number().optional(),
});

// Get time cards for an employee within a date range
router.get('/:restaurantId/:employeeId', authenticateToken, async (req, res) => {
  try {
    const { restaurantId, employeeId } = req.params;
    const { from, to } = req.query;

    if (!from || !to || typeof from !== 'string' || typeof to !== 'string') {
      return res.status(400).json({ error: 'Invalid date range' });
    }

    const timeCards = await prisma.time_cards.findMany({
      where: {
        restaurant_id: parseInt(restaurantId),
        owner_id: parseInt(employeeId),
        time_in: {
          gte: new Date(from),
          lte: new Date(to),
        },
        deleted: false,
      },
      orderBy: {
        time_in: 'desc',
      },
    });

    res.json(timeCards);
  } catch (error) {
    console.error('Error fetching time cards:', error);
    res.status(500).json({ error: 'Failed to fetch time cards' });
  }
});

// Create a new time card
router.post('/', authenticateToken, async (req, res) => {
  try {
    console.group('Time Card Creation Debug');
    console.log('Received request body:', req.body);

    // Validate the request body
    const data = timeCardSchema.parse(req.body);
    console.log('Validated data:', data);
    
    // Calculate time differences and totals
    const timeIn = new Date(data.time_in);
    let regularTime = 0;
    let breakTime = 0;
    let totalTime = 0;

    if (data.time_out) {
      const timeOut = new Date(data.time_out);
      regularTime = (timeOut.getTime() - timeIn.getTime()) / (1000 * 60 * 60); // Convert to hours
    }

    // Only calculate break time if break times are provided
    if (data.break1_time_in && data.break1_time_out) {
      const break1In = new Date(`1970-01-01T${data.break1_time_in}`);
      const break1Out = new Date(`1970-01-01T${data.break1_time_out}`);
      breakTime += (break1Out.getTime() - break1In.getTime()) / (1000 * 60 * 60);
    }

    if (data.break2_time_in && data.break2_time_out) {
      const break2In = new Date(`1970-01-01T${data.break2_time_in}`);
      const break2Out = new Date(`1970-01-01T${data.break2_time_out}`);
      breakTime += (break2Out.getTime() - break2In.getTime()) / (1000 * 60 * 60);
    }

    totalTime = regularTime - breakTime;

    console.log('Calculated times:', {
      regularTime,
      breakTime,
      totalTime
    });

    const timeCard = await prisma.time_cards.create({
      data: {
        ...data,
        break1_time_in: data.break1_time_in || null,
        break1_time_out: data.break1_time_out || null,
        break2_time_in: data.break2_time_in || null,
        break2_time_out: data.break2_time_out || null,
        regular_time: regularTime,
        break_time: breakTime,
        total_time: totalTime,
        deleted: false,
        delete_count: 0,
        added: true,
        edited: false,
      },
    });

    console.log('Created time card:', timeCard);
    console.groupEnd();

    // Convert BigInt to string before sending response
    const responseData = {
      ...timeCard,
      time_card_id: timeCard.time_card_id.toString()
    };

    res.status(201).json(responseData);
  } catch (error) {
    console.error('Error creating time card:', error);
    if (error instanceof z.ZodError) {
      console.log('Validation errors:', error.errors);
      res.status(400).json({ error: 'Invalid time card data', details: error.errors });
    } else {
      res.status(500).json({ error: 'Failed to create time card' });
    }
  }
});

// Update a time card
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const data = timeCardSchema.parse(req.body);
    
    // Calculate time differences and totals (same as create)
    const timeIn = new Date(data.time_in);
    let regularTime = 0;
    let breakTime = 0;
    let totalTime = 0;

    if (data.time_out) {
      const timeOut = new Date(data.time_out);
      regularTime = (timeOut.getTime() - timeIn.getTime()) / (1000 * 60 * 60);
    }

    if (data.break1_time_in && data.break1_time_out) {
      const break1In = new Date(data.break1_time_in);
      const break1Out = new Date(data.break1_time_out);
      breakTime += (break1Out.getTime() - break1In.getTime()) / (1000 * 60 * 60);
    }

    if (data.break2_time_in && data.break2_time_out) {
      const break2In = new Date(data.break2_time_in);
      const break2Out = new Date(data.break2_time_out);
      breakTime += (break2Out.getTime() - break2In.getTime()) / (1000 * 60 * 60);
    }

    totalTime = regularTime - breakTime;

    const timeCard = await prisma.time_cards.update({
      where: { time_card_id: parseInt(id) },
      data: {
        ...data,
        regular_time: regularTime,
        break_time: breakTime,
        total_time: totalTime,
        edited: true,
      },
    });

    res.json(timeCard);
  } catch (error) {
    console.error('Error updating time card:', error);
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid time card data', details: error.errors });
    } else {
      res.status(500).json({ error: 'Failed to update time card' });
    }
  }
});

// Delete a time card (soft delete)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const timeCard = await prisma.time_cards.update({
      where: { time_card_id: parseInt(id) },
      data: {
        deleted: true,
        delete_count: {
          increment: 1
        }
      },
    });

    res.json(timeCard);
  } catch (error) {
    console.error('Error deleting time card:', error);
    res.status(500).json({ error: 'Failed to delete time card' });
  }
});

export default router; 