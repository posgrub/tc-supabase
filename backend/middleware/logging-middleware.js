// ========================================================================
// LOGGING MIDDLEWARE
// ========================================================================
// This middleware automatically logs actions in your Express routes

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// ========================================================================
// 1. AUTOMATIC LOGGING MIDDLEWARE
// ========================================================================

// Middleware to automatically log employee actions
function logEmployeeAction(actionType, actionDetails = {}) {
  return async (req, res, next) => {
    const originalSend = res.send;
    
    res.send = async function(data) {
      try {
        // Only log if the request was successful
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const { pin } = req.body;
          const ipAddress = req.ip || req.connection.remoteAddress;
          const userAgent = req.get('User-Agent');

          // Find employee by PIN
          const employee = await prisma.employees.findFirst({
            where: { access_code: pin }
          });

          if (employee) {
            // Get active time card if it exists
            const timeCard = await prisma.time_cards.findFirst({
              where: {
                owner_id: employee.employee_id,
                time_out: null,
                deleted: false
              }
            });

            // Log the action
            await prisma.$queryRaw`
              SELECT log_employee_time_card_action(
                ${timeCard?.time_card_id || null},
                ${employee.restaurant_id},
                ${employee.employee_id},
                ${actionType},
                ${JSON.stringify(actionDetails)}::jsonb,
                ${ipAddress},
                ${userAgent}
              )
            `;
          }
        }
      } catch (error) {
        console.error('Logging error:', error);
        // Don't fail the request if logging fails
      }

      // Call the original send method
      originalSend.call(this, data);
    };

    next();
  };
}

// Middleware to automatically log admin actions
function logAdminAction(actionType, getActionDetails = () => ({})) {
  return async (req, res, next) => {
    const originalSend = res.send;
    
    res.send = async function(data) {
      try {
        // Only log if the request was successful
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const userId = req.user?.id;
          const ipAddress = req.ip || req.connection.remoteAddress;
          const userAgent = req.get('User-Agent');

          if (userId) {
            const actionDetails = getActionDetails(req, res);
            
            // Log the action
            await prisma.$queryRaw`
              SELECT log_user_time_card_action(
                ${actionDetails.timeCardId || null},
                ${actionDetails.restaurantId || null},
                ${actionDetails.ownerId || null},
                ${actionType},
                ${userId},
                ${JSON.stringify(actionDetails)}::jsonb,
                ${ipAddress},
                ${userAgent}
              )
            `;
          }
        }
      } catch (error) {
        console.error('Logging error:', error);
        // Don't fail the request if logging fails
      }

      // Call the original send method
      originalSend.call(this, data);
    };

    next();
  };
}

// ========================================================================
// 2. SPECIFIC ACTION LOGGING FUNCTIONS
// ========================================================================

// Log time card edit with before/after comparison
async function logTimeCardEdit(timeCardId, fieldName, oldValue, newValue, reason, req) {
  try {
    const userId = req.user?.id;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');

    const timeCard = await prisma.time_cards.findUnique({
      where: { time_card_id: timeCardId },
      include: { owner: true }
    });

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
  } catch (error) {
    console.error('Time card edit logging error:', error);
  }
}

// Log time card deletion
async function logTimeCardDeletion(timeCardId, reason, req) {
  try {
    const userId = req.user?.id;
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');

    const timeCard = await prisma.time_cards.findUnique({
      where: { time_card_id: timeCardId },
      include: { owner: true }
    });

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
  } catch (error) {
    console.error('Time card deletion logging error:', error);
  }
}

// Log break operation
async function logBreakOperation(timeCardId, breakNumber, operation, breakTime, reason, req, isEmployee = false) {
  try {
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');

    const timeCard = await prisma.time_cards.findUnique({
      where: { time_card_id: timeCardId },
      include: { owner: true }
    });

    if (isEmployee) {
      await prisma.$queryRaw`
        SELECT log_break_operation(
          ${timeCardId},
          ${timeCard.restaurant_id},
          ${timeCard.owner_id},
          ${breakNumber},
          ${operation},
          ${timeCard.owner_id},
          NULL,
          ${breakTime},
          ${reason},
          ${ipAddress},
          ${userAgent}
        )
      `;
    } else {
      const userId = req.user?.id;
      await prisma.$queryRaw`
        SELECT log_break_operation(
          ${timeCardId},
          ${timeCard.restaurant_id},
          ${timeCard.owner_id},
          ${breakNumber},
          ${operation},
          NULL,
          ${userId},
          ${breakTime},
          ${reason},
          ${ipAddress},
          ${userAgent}
        )
      `;
    }
  } catch (error) {
    console.error('Break operation logging error:', error);
  }
}

// ========================================================================
// 3. USAGE EXAMPLES
// ========================================================================

// Example: Employee clock in route with automatic logging
function employeeClockInRoute(req, res) {
  // Your existing clock in logic here
  // The middleware will automatically log the action
  res.json({ success: true, message: 'Clocked in' });
}

// Example: Admin edit time card route
async function adminEditTimeCardRoute(req, res) {
  try {
    const { timeCardId, fieldName, newValue, reason } = req.body;
    
    // Get current value
    const timeCard = await prisma.time_cards.findUnique({
      where: { time_card_id: timeCardId }
    });
    const oldValue = timeCard[fieldName];

    // Update time card
    await prisma.time_cards.update({
      where: { time_card_id: timeCardId },
      data: { [fieldName]: newValue, edited: true }
    });

    // Log the edit
    await logTimeCardEdit(timeCardId, fieldName, oldValue, newValue, reason, req);

    res.json({ success: true, message: 'Updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Update failed' });
  }
}

// ========================================================================
// 4. ROUTE SETUP WITH LOGGING
// ========================================================================

function setupRoutesWithLogging(app) {
  // Employee routes with automatic logging
  app.post('/api/employee/clock-in', 
    logEmployeeAction('CLOCK_IN', { source: 'PIN' }), 
    employeeClockInRoute
  );
  
  app.post('/api/employee/clock-out', 
    logEmployeeAction('CLOCK_OUT', { source: 'PIN' }), 
    (req, res) => {
      // Your clock out logic
      res.json({ success: true });
    }
  );

  // Admin routes with automatic logging
  app.put('/api/admin/time-card/edit',
    logAdminAction('TIME_CARD_EDIT', (req) => ({
      timeCardId: req.body.timeCardId,
      fieldName: req.body.fieldName,
      reason: req.body.reason
    })),
    adminEditTimeCardRoute
  );

  app.delete('/api/admin/time-card/delete',
    logAdminAction('TIME_CARD_DELETE', (req) => ({
      timeCardId: req.body.timeCardId,
      reason: req.body.reason
    })),
    async (req, res) => {
      try {
        const { timeCardId, reason } = req.body;
        
        // Soft delete
        await prisma.time_cards.update({
          where: { time_card_id: timeCardId },
          data: { deleted: true }
        });

        // Log deletion
        await logTimeCardDeletion(timeCardId, reason, req);

        res.json({ success: true });
      } catch (error) {
        res.status(500).json({ error: 'Delete failed' });
      }
    }
  );
}

// ========================================================================
// 5. SIMPLE LOGGING UTILITY
// ========================================================================

// Simple function to log any action
async function logAction(actionType, details, req, res) {
  try {
    const ipAddress = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');
    const userId = req.user?.id;

    // Determine if it's an employee or user action
    if (req.body.pin) {
      // Employee action
      const employee = await prisma.employees.findFirst({
        where: { access_code: req.body.pin }
      });

      if (employee) {
        await prisma.$queryRaw`
          SELECT log_employee_time_card_action(
            ${details.timeCardId || null},
            ${employee.restaurant_id},
            ${employee.employee_id},
            ${actionType},
            ${JSON.stringify(details)}::jsonb,
            ${ipAddress},
            ${userAgent}
          )
        `;
      }
    } else if (userId) {
      // User action
      await prisma.$queryRaw`
        SELECT log_user_time_card_action(
          ${details.timeCardId || null},
          ${details.restaurantId || null},
          ${details.ownerId || null},
          ${actionType},
          ${userId},
          ${JSON.stringify(details)}::jsonb,
          ${ipAddress},
          ${userAgent}
        )
      `;
    }
  } catch (error) {
    console.error('Logging error:', error);
  }
}

module.exports = {
  logEmployeeAction,
  logAdminAction,
  logTimeCardEdit,
  logTimeCardDeletion,
  logBreakOperation,
  logAction,
  setupRoutesWithLogging
}; 