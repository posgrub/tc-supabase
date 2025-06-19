// ========================================================================
// LOGGING INTEGRATION EXAMPLES
// ========================================================================
// This file shows how to integrate the enhanced logging functions
// into your Express API routes

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// ========================================================================
// 1. EMPLOYEE ACTIONS (PIN-BASED CLOCK IN/OUT)
// ========================================================================

// Example: Employee clocks in via PIN
async function employeeClockIn(req, res) {
  try {
    const { pin, jobId } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');

    // Find employee by PIN
    const employee = await prisma.employees.findFirst({
      where: { access_code: pin }
    });

    if (!employee) {
      return res.status(401).json({ error: 'Invalid PIN' });
    }

    // Create time card
    const timeCard = await prisma.time_cards.create({
      data: {
        restaurant_id: employee.restaurant_id,
        owner_id: employee.employee_id,
        jobs_id: jobId,
        time_in: new Date(),
        pay_rate: employee.pay_rate1 // or appropriate pay rate
      }
    });

    // Log the clock in action
    await prisma.$queryRaw`
      SELECT log_employee_time_card_action(
        ${timeCard.time_card_id},
        ${employee.restaurant_id},
        ${employee.employee_id},
        'CLOCK_IN',
        ${JSON.stringify({
          clock_in_time: timeCard.time_in,
          job_id: jobId,
          pay_rate: timeCard.pay_rate
        })}::jsonb,
        ${ipAddress},
        ${userAgent}
      )
    `;

    res.json({ 
      success: true, 
      message: 'Clocked in successfully',
      timeCardId: timeCard.time_card_id 
    });

  } catch (error) {
    console.error('Clock in error:', error);
    res.status(500).json({ error: 'Clock in failed' });
  }
}

// Example: Employee clocks out
async function employeeClockOut(req, res) {
  try {
    const { pin } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');

    // Find employee and active time card
    const employee = await prisma.employees.findFirst({
      where: { access_code: pin }
    });

    const timeCard = await prisma.time_cards.findFirst({
      where: {
        owner_id: employee.employee_id,
        time_out: null,
        deleted: false
      }
    });

    if (!timeCard) {
      return res.status(400).json({ error: 'No active time card found' });
    }

    // Update time card
    const updatedTimeCard = await prisma.time_cards.update({
      where: { time_card_id: timeCard.time_card_id },
      data: { time_out: new Date() }
    });

    // Log the clock out action
    await prisma.$queryRaw`
      SELECT log_employee_time_card_action(
        ${timeCard.time_card_id},
        ${employee.restaurant_id},
        ${employee.employee_id},
        'CLOCK_OUT',
        ${JSON.stringify({
          clock_out_time: updatedTimeCard.time_out,
          total_hours: calculateTotalHours(timeCard.time_in, updatedTimeCard.time_out)
        })}::jsonb,
        ${ipAddress},
        ${userAgent}
      )
    `;

    res.json({ 
      success: true, 
      message: 'Clocked out successfully' 
    });

  } catch (error) {
    console.error('Clock out error:', error);
    res.status(500).json({ error: 'Clock out failed' });
  }
}

// ========================================================================
// 2. ADMIN/MANAGER ACTIONS
// ========================================================================

// Example: Admin edits time card
async function adminEditTimeCard(req, res) {
  try {
    const { timeCardId, fieldName, newValue, reason } = req.body;
    const userId = req.user.id; // From auth middleware
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');

    // Get current time card
    const timeCard = await prisma.time_cards.findUnique({
      where: { time_card_id: timeCardId },
      include: { owner: true }
    });

    const oldValue = timeCard[fieldName];

    // Update time card
    const updatedTimeCard = await prisma.time_cards.update({
      where: { time_card_id: timeCardId },
      data: { 
        [fieldName]: newValue,
        edited: true
      }
    });

    // Log the edit action
    await prisma.$queryRaw`
      SELECT log_time_card_edit(
        ${timeCardId},
        ${timeCard.restaurant_id},
        ${timeCard.owner_id},
        ${userId},
        ${fieldName},
        ${oldValue?.toString() || 'NULL'},
        ${newValue?.toString() || 'NULL'},
        ${reason},
        ${ipAddress},
        ${userAgent}
      )
    `;

    res.json({ 
      success: true, 
      message: 'Time card updated successfully' 
    });

  } catch (error) {
    console.error('Edit time card error:', error);
    res.status(500).json({ error: 'Edit failed' });
  }
}

// Example: Admin deletes time card
async function adminDeleteTimeCard(req, res) {
  try {
    const { timeCardId, reason } = req.body;
    const userId = req.user.id;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');

    // Get time card info before deletion
    const timeCard = await prisma.time_cards.findUnique({
      where: { time_card_id: timeCardId },
      include: { owner: true }
    });

    // Soft delete (mark as deleted)
    await prisma.time_cards.update({
      where: { time_card_id: timeCardId },
      data: { 
        deleted: true,
        delete_count: (timeCard.delete_count || 0) + 1
      }
    });

    // Log the deletion
    await prisma.$queryRaw`
      SELECT log_time_card_deletion(
        ${timeCardId},
        ${timeCard.restaurant_id},
        ${timeCard.owner_id},
        ${userId},
        ${reason},
        true,
        ${ipAddress},
        ${userAgent}
      )
    `;

    res.json({ 
      success: true, 
      message: 'Time card deleted successfully' 
    });

  } catch (error) {
    console.error('Delete time card error:', error);
    res.status(500).json({ error: 'Delete failed' });
  }
}

// ========================================================================
// 3. BREAK MANAGEMENT
// ========================================================================

// Example: Employee starts break
async function employeeStartBreak(req, res) {
  try {
    const { pin, breakNumber } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');

    const employee = await prisma.employees.findFirst({
      where: { access_code: pin }
    });

    const timeCard = await prisma.time_cards.findFirst({
      where: {
        owner_id: employee.employee_id,
        time_out: null,
        deleted: false
      }
    });

    const breakTime = new Date();
    const breakField = `break${breakNumber}_time_in`;

    // Update time card with break start
    await prisma.time_cards.update({
      where: { time_card_id: timeCard.time_card_id },
      data: { [breakField]: breakTime }
    });

    // Log break start
    await prisma.$queryRaw`
      SELECT log_break_operation(
        ${timeCard.time_card_id},
        ${employee.restaurant_id},
        ${employee.employee_id},
        ${breakNumber},
        'START',
        ${employee.employee_id},
        NULL,
        ${breakTime.toTimeString().split(' ')[0]},
        'Break started',
        ${ipAddress},
        ${userAgent}
      )
    `;

    res.json({ 
      success: true, 
      message: `Break ${breakNumber} started` 
    });

  } catch (error) {
    console.error('Start break error:', error);
    res.status(500).json({ error: 'Start break failed' });
  }
}

// ========================================================================
// 4. SYSTEM OPERATIONS
// ========================================================================

// Example: Automatic overtime calculation
async function calculateOvertime(timeCardId) {
  try {
    const timeCard = await prisma.time_cards.findUnique({
      where: { time_card_id: timeCardId },
      include: { 
        owner: true,
        restaurant: { include: { restaurant_settings: true } }
      }
    });

    // Your overtime calculation logic here
    const dailyOvertime = 2.5; // Example
    const weeklyOvertime = 5.0; // Example

    // Update time card with overtime
    await prisma.time_cards.update({
      where: { time_card_id: timeCardId },
      data: {
        daily_overtime: dailyOvertime,
        weekly_overtime: weeklyOvertime
      }
    });

    // Log overtime calculation
    await prisma.$queryRaw`
      SELECT log_overtime_calculation(
        ${timeCardId},
        ${timeCard.restaurant_id},
        ${timeCard.owner_id},
        ${dailyOvertime},
        ${weeklyOvertime},
        0.0,
        'AUTOMATIC',
        NULL,
        'SYSTEM',
        'SYSTEM'
      )
    `;

  } catch (error) {
    console.error('Overtime calculation error:', error);
  }
}

// ========================================================================
// 5. BULK OPERATIONS
// ========================================================================

// Example: Bulk approve time cards
async function bulkApproveTimeCards(req, res) {
  try {
    const { timeCardIds } = req.body;
    const userId = req.user.id;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');

    // Get restaurant ID from first time card
    const firstTimeCard = await prisma.time_cards.findUnique({
      where: { time_card_id: timeCardIds[0] }
    });

    // Update all time cards
    await prisma.time_cards.updateMany({
      where: { time_card_id: { in: timeCardIds } },
      data: { approved: true }
    });

    // Log bulk operation
    await prisma.$queryRaw`
      SELECT log_bulk_operation(
        ${firstTimeCard.restaurant_id},
        'BULK_APPROVAL',
        ${timeCardIds}::int[],
        ${userId},
        ${JSON.stringify({
          approved_count: timeCardIds.length,
          rejected_count: 0,
          approval_date: new Date().toISOString()
        })}::jsonb,
        ${ipAddress},
        ${userAgent}
      )
    `;

    res.json({ 
      success: true, 
      message: `${timeCardIds.length} time cards approved` 
    });

  } catch (error) {
    console.error('Bulk approval error:', error);
    res.status(500).json({ error: 'Bulk approval failed' });
  }
}

// ========================================================================
// 6. COMPLIANCE VIOLATIONS
// ========================================================================

// Example: Detect and log overtime violation
async function checkOvertimeViolation(timeCardId) {
  try {
    const timeCard = await prisma.time_cards.findUnique({
      where: { time_card_id: timeCardId },
      include: { 
        owner: true,
        restaurant: { include: { restaurant_settings: true } }
      }
    });

    const weeklyHours = timeCard.total_time || 0;
    const weeklyLimit = timeCard.restaurant.restaurant_settings.overtime_weekly_hours;

    if (weeklyHours > weeklyLimit) {
      // Log violation
      await prisma.$queryRaw`
        SELECT log_compliance_violation(
          ${timeCardId},
          ${timeCard.restaurant_id},
          ${timeCard.owner_id},
          'OVERTIME_VIOLATION',
          ${JSON.stringify({
            weekly_hours: weeklyHours,
            overtime_limit: weeklyLimit,
            violation_hours: weeklyHours - weeklyLimit
          })}::jsonb,
          NULL,
          'SYSTEM',
          'SYSTEM'
        )
      `;
    }

  } catch (error) {
    console.error('Overtime violation check error:', error);
  }
}

// ========================================================================
// 7. HELPER FUNCTIONS
// ========================================================================

function calculateTotalHours(timeIn, timeOut) {
  if (!timeIn || !timeOut) return 0;
  const diffMs = timeOut - timeIn;
  return diffMs / (1000 * 60 * 60); // Convert to hours
}

// ========================================================================
// 8. EXPRESS ROUTE SETUP
// ========================================================================

// Example route setup
function setupLoggingRoutes(app) {
  // Employee routes
  app.post('/api/employee/clock-in', employeeClockIn);
  app.post('/api/employee/clock-out', employeeClockOut);
  app.post('/api/employee/break-start', employeeStartBreak);

  // Admin routes
  app.put('/api/admin/time-card/edit', adminEditTimeCard);
  app.delete('/api/admin/time-card/delete', adminDeleteTimeCard);
  app.post('/api/admin/time-cards/bulk-approve', bulkApproveTimeCards);
}

module.exports = {
  setupLoggingRoutes,
  calculateOvertime,
  checkOvertimeViolation
}; 