import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ========================================================================
// LOGGING UTILITY FUNCTIONS
// ========================================================================

// Main logging function that follows your program's structure
export async function logTimeCardAction(
  timeCardId: bigint | null,
  restaurantId: number,
  ownerId: number | null,
  actionType: string,
  actionDetails: any = {},
  createdByEmployee: number | null = null,
  createdByUser: bigint | null = null,
  ipAddress: string | null = null,
  userAgent: string | null = null
): Promise<bigint> {
  try {
    // Debug logging to see exact values and types
    console.log('=== LOGGING DEBUG ===');
    console.log('timeCardId:', timeCardId, 'type:', typeof timeCardId);
    console.log('restaurantId:', restaurantId, 'type:', typeof restaurantId);
    console.log('ownerId:', ownerId, 'type:', typeof ownerId);
    console.log('actionType:', actionType, 'type:', typeof actionType);
    console.log('actionDetails:', actionDetails, 'type:', typeof actionDetails);
    console.log('createdByEmployee:', createdByEmployee, 'type:', typeof createdByEmployee);
    console.log('createdByUser:', createdByUser, 'type:', typeof createdByUser);
    console.log('ipAddress:', ipAddress, 'type:', typeof ipAddress);
    console.log('userAgent:', userAgent, 'type:', typeof userAgent);
    
    console.log('=== END DEBUG ===');
    
    // Use explicit type casting to match PostgreSQL function signature exactly
    const result = await prisma.$queryRaw<[{ log_id: bigint }]>`
      SELECT log_time_card_action(
        ${timeCardId}::bigint,
        ${restaurantId}::int,
        ${ownerId}::int,
        ${actionType}::varchar(50),
        ${JSON.stringify(actionDetails)}::jsonb,
        ${createdByEmployee}::int,
        ${createdByUser}::bigint,
        ${ipAddress}::varchar(45),
        ${userAgent}::text
      ) as log_id
    `;
    return result[0].log_id;
  } catch (error) {
    console.error('Logging error:', error);
    // Don't throw - logging failures shouldn't break the app
    return BigInt(0);
  }
}

// Log employee actions (PIN-based operations)
export async function logEmployeeAction(
  timeCardId: bigint | null,
  restaurantId: number,
  employeeId: number,
  actionType: string,
  actionDetails: any = {},
  ipAddress: string | null = null,
  userAgent: string | null = null
): Promise<bigint> {
  try {
    // Get employee details for better logging
    const employee = await prisma.employees.findUnique({
      where: { employee_id: employeeId },
      select: { first_name: true, last_name: true, nickname: true }
    });
    
    // Enhance action details with employee info
    const enhancedActionDetails = {
      ...actionDetails,
      employee_name: employee ? `${employee.first_name || ''} ${employee.last_name || ''}`.trim() : 'Unknown',
      employee_nickname: employee?.nickname || null
    };
    
    return logTimeCardAction(
      timeCardId,
      restaurantId,
      employeeId,
      actionType,
      enhancedActionDetails,
      employeeId, // createdByEmployee
      null, // createdByUser
      ipAddress,
      userAgent
    );
  } catch (error) {
    console.error('Error getting employee details for logging:', error);
    // Fallback to basic logging if employee lookup fails
    return logTimeCardAction(
      timeCardId,
      restaurantId,
      employeeId,
      actionType,
      actionDetails,
      employeeId, // createdByEmployee
      null, // createdByUser
      ipAddress,
      userAgent
    );
  }
}

// Log user actions (admin/manager operations)
export async function logUserAction(
  timeCardId: bigint | null,
  restaurantId: number,
  ownerId: number | null,
  actionType: string,
  userId: bigint,
  actionDetails: any = {},
  ipAddress: string | null = null,
  userAgent: string | null = null
): Promise<bigint> {
  return logTimeCardAction(
    timeCardId,
    restaurantId,
    ownerId,
    actionType,
    actionDetails,
    null, // createdByEmployee
    userId, // createdByUser
    ipAddress,
    userAgent
  );
}

// ========================================================================
// SPECIFIC ACTION LOGGING FUNCTIONS
// ========================================================================

// Log time card creation
export async function logTimeCardCreation(
  timeCardId: bigint,
  restaurantId: number,
  employeeId: number,
  isEmployeeAction: boolean,
  userId?: bigint,
  ipAddress?: string,
  userAgent?: string,
  additionalDetails: any = {}
): Promise<void> {
  console.log('logTimeCardCreation called', { timeCardId, restaurantId, employeeId, isEmployeeAction, userId, ipAddress, userAgent, additionalDetails });
  const actionDetails = {
    created_at: new Date().toISOString(),
    ...additionalDetails,
    source: additionalDetails?.source || (isEmployeeAction ? 'PIN' : 'ADMIN')
  };

  if (isEmployeeAction) {
    await logEmployeeAction(
      timeCardId,
      restaurantId,
      employeeId,
      'TIME_CARD_CREATE',
      actionDetails,
      ipAddress || null,
      userAgent || null
    );
  } else if (userId) {
    await logUserAction(
      timeCardId,
      restaurantId,
      employeeId,
      'TIME_CARD_CREATE',
      userId,
      actionDetails,
      ipAddress || null,
      userAgent || null
    );
  }
}

// Log clock in action
export async function logClockIn(
  timeCardId: bigint,
  restaurantId: number,
  employeeId: number,
  isEmployeeAction: boolean,
  userId?: bigint,
  ipAddress?: string,
  userAgent?: string,
  additionalDetails: any = {}
): Promise<void> {
  console.log('logClockIn called', { timeCardId, restaurantId, employeeId, isEmployeeAction, userId, ipAddress, userAgent, additionalDetails });
  const actionDetails = {
    clock_in_time: new Date().toISOString(),
    ...additionalDetails,
    source: additionalDetails?.source || (isEmployeeAction ? 'PIN' : 'ADMIN')
  };

  if (isEmployeeAction) {
    await logEmployeeAction(
      timeCardId,
      restaurantId,
      employeeId,
      'CLOCK_IN',
      actionDetails,
      ipAddress || null,
      userAgent || null
    );
  } else if (userId) {
    await logUserAction(
      timeCardId,
      restaurantId,
      employeeId,
      'CLOCK_IN',
      userId,
      actionDetails,
      ipAddress || null,
      userAgent || null
    );
  }
}

// Log clock out action
export async function logClockOut(
  timeCardId: bigint,
  restaurantId: number,
  employeeId: number,
  isEmployeeAction: boolean,
  userId?: bigint,
  ipAddress?: string,
  userAgent?: string,
  additionalDetails: any = {}
): Promise<void> {
  const actionDetails = {
    clock_out_time: new Date().toISOString(),
    ...additionalDetails,
    source: additionalDetails?.source || (isEmployeeAction ? 'PIN' : 'ADMIN')
  };

  if (isEmployeeAction) {
    await logEmployeeAction(
      timeCardId,
      restaurantId,
      employeeId,
      'CLOCK_OUT',
      actionDetails,
      ipAddress || null,
      userAgent || null
    );
  } else if (userId) {
    await logUserAction(
      timeCardId,
      restaurantId,
      employeeId,
      'CLOCK_OUT',
      userId,
      actionDetails,
      ipAddress || null,
      userAgent || null
    );
  }
}

// Log break operations
export async function logBreakOperation(
  timeCardId: bigint,
  restaurantId: number,
  employeeId: number,
  breakNumber: number,
  operation: 'START' | 'END' | 'EDIT' | 'DELETE',
  isEmployeeAction: boolean,
  userId?: bigint,
  ipAddress?: string | null,
  userAgent?: string | null,
  additionalDetails: any = {}
): Promise<void> {
  const actionType = `BREAK${breakNumber}_${operation}`;
  const actionDetails = {
    break_number: breakNumber,
    operation,
    break_time: new Date().toISOString(),
    ...additionalDetails,
    source: additionalDetails?.source || (isEmployeeAction ? 'PIN' : 'ADMIN')
  };

  if (isEmployeeAction) {
    await logEmployeeAction(
      timeCardId,
      restaurantId,
      employeeId,
      actionType,
      actionDetails,
      ipAddress || null,
      userAgent || null
    );
  } else if (userId) {
    await logUserAction(
      timeCardId,
      restaurantId,
      employeeId,
      actionType,
      userId,
      actionDetails,
      ipAddress || null,
      userAgent || null
    );
  }
}

// Log time card edit
export async function logTimeCardEdit(
  timeCardId: bigint,
  restaurantId: number,
  employeeId: number,
  fieldName: string,
  oldValue: any,
  newValue: any,
  userId?: bigint,
  reason?: string,
  ipAddress?: string,
  userAgent?: string,
  additionalDetails: any = {}
): Promise<void> {
  const actionDetails = {
    field_name: fieldName,
    old_value: oldValue?.toString() || 'NULL',
    new_value: newValue?.toString() || 'NULL',
    edit_reason: reason,
    edited_at: new Date().toISOString(),
    ...additionalDetails,
    source: additionalDetails?.source || 'ADMIN'
  };

  await logUserAction(
    timeCardId,
    restaurantId,
    employeeId,
    'TIME_CARD_EDIT',
    userId || BigInt(0),
    actionDetails,
    ipAddress || null,
    userAgent || null
  );
}

// Log time card deletion
export async function logTimeCardDeletion(
  timeCardId: bigint,
  restaurantId: number,
  employeeId: number,
  userId?: bigint,
  reason?: string,
  ipAddress?: string,
  userAgent?: string,
  additionalDetails: any = {}
): Promise<void> {
  const actionDetails = {
    deletion_reason: reason,
    deleted_at: new Date().toISOString(),
    recovery_available: true,
    ...additionalDetails,
    source: additionalDetails?.source || 'ADMIN'
  };

  await logUserAction(
    timeCardId,
    restaurantId,
    employeeId,
    'TIME_CARD_DELETE',
    userId || BigInt(0),
    actionDetails,
    ipAddress || null,
    userAgent || null
  );
}

// Log time card restoration
export async function logTimeCardRestoration(
  timeCardId: bigint,
  restaurantId: number,
  employeeId: number,
  userId: bigint,
  reason?: string,
  ipAddress?: string,
  userAgent?: string,
  additionalDetails: any = {}
): Promise<void> {
  const actionDetails = {
    restoration_reason: reason,
    restored_at: new Date().toISOString(),
    ...additionalDetails,
    source: additionalDetails?.source || 'ADMIN'
  };

  await logUserAction(
    timeCardId,
    restaurantId,
    employeeId,
    'TIME_CARD_RESTORE',
    userId,
    actionDetails,
    ipAddress || null,
    userAgent || null
  );
}

// ========================================================================
// HELPER FUNCTIONS
// ========================================================================

// Get IP address from request
export function getIpAddress(req: any): string | null {
  return req.ip || 
         req.connection?.remoteAddress || 
         req.socket?.remoteAddress || 
         req.connection?.socket?.remoteAddress || 
         null;
}

// Get user agent from request
export function getUserAgent(req: any): string | null {
  return req.get('User-Agent') || null;
}

// ========================================================================
// BULK OPERATION LOGGING
// ========================================================================

// Log bulk operations
export async function logBulkOperation(
  restaurantId: number,
  operationType: string,
  affectedTimeCards: bigint[],
  userId: bigint,
  operationSummary: any = {},
  ipAddress?: string,
  userAgent?: string
): Promise<void> {
  const actionDetails = {
    operation_type: operationType,
    affected_time_cards_count: affectedTimeCards.length,
    affected_time_cards: affectedTimeCards.map(id => id.toString()),
    operation_summary: operationSummary,
    performed_at: new Date().toISOString()
  };

  await logUserAction(
    null, // No specific time card for bulk operations
    restaurantId,
    null, // No specific owner for bulk operations
    'BULK_OPERATION',
    userId,
    actionDetails,
    ipAddress || null,
    userAgent || null
  );
}

// ========================================================================
// SYSTEM OPERATION LOGGING
// ========================================================================

// Log system operations
export async function logSystemOperation(
  restaurantId: number,
  operationType: string,
  operationDetails: any = {},
  systemUserId?: bigint,
  ipAddress?: string
): Promise<void> {
  await logTimeCardAction(
    null, // No specific time card
    restaurantId,
    null, // No specific owner
    operationType,
    operationDetails,
    null, // No employee
    systemUserId || null,
    ipAddress || 'SYSTEM',
    'SYSTEM'
  );
} 