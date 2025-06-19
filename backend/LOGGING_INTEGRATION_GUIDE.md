# Logging Integration Guide

This guide shows how to integrate the enhanced logging system into your existing Express routes, following the program's TypeScript/Prisma structure.

## Overview

The logging system has been integrated into your time clock application to track all time card actions with detailed context. It follows your existing patterns and won't break your application if logging fails.

## What's Already Integrated

### 1. Time Cards Route (`/src/routes/timecards.ts`)

The following actions are now automatically logged:

- **Clock In** (`/punch` route)
  - Logs time card creation
  - Logs clock in action with job and pay rate details
  - Tracks IP address and user agent

- **Clock Out** (`/punch` route)
  - Logs clock out action with total hours and pay calculations
  - Includes overtime and regular time breakdown

- **Break Operations** (`/break` route)
  - Logs break start/end for both break1 and break2
  - Tracks break time and field updates

## How to Add Logging to Other Routes

### 1. Import Logging Functions

Add this import to your route file:

```typescript
import { 
  logTimeCardEdit, 
  logTimeCardDeletion, 
  logTimeCardRestoration,
  logUserAction,
  getIpAddress, 
  getUserAgent 
} from '../utils/logging';
```

### 2. Log Admin/Manager Actions

For routes that require authentication (admin actions):

```typescript
// Example: Edit time card route
router.put('/timecards/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { fieldName, newValue, reason } = req.body;
    const userId = req.user?.id; // From your auth middleware

    // Get current time card
    const timeCard = await prisma.time_cards.findUnique({
      where: { time_card_id: BigInt(id) },
      include: { owner: true }
    });

    const oldValue = timeCard[fieldName];

    // Update time card
    const updatedTimeCard = await prisma.time_cards.update({
      where: { time_card_id: BigInt(id) },
      data: { [fieldName]: newValue, edited: true }
    });

    // Log the edit action
    try {
      await logTimeCardEdit(
        BigInt(id),
        timeCard.restaurant_id,
        timeCard.owner_id,
        fieldName,
        oldValue,
        newValue,
        userId,
        reason,
        getIpAddress(req) || undefined,
        getUserAgent(req) || undefined
      );
    } catch (loggingError) {
      console.error('Logging error:', loggingError);
      // Don't fail the request if logging fails
    }

    res.json({ success: true, timeCard: updatedTimeCard });
  } catch (error) {
    console.error('Error updating time card:', error);
    res.status(500).json({ error: 'Update failed' });
  }
});
```

### 3. Log Time Card Deletion

```typescript
// Example: Delete time card route
router.delete('/timecards/:id', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const userId = req.user?.id;

    // Get time card info before deletion
    const timeCard = await prisma.time_cards.findUnique({
      where: { time_card_id: BigInt(id) },
      include: { owner: true }
    });

    // Soft delete
    await prisma.time_cards.update({
      where: { time_card_id: BigInt(id) },
      data: { 
        deleted: true,
        delete_count: (timeCard.delete_count || 0) + 1
      }
    });

    // Log the deletion
    try {
      await logTimeCardDeletion(
        BigInt(id),
        timeCard.restaurant_id,
        timeCard.owner_id,
        userId,
        reason,
        getIpAddress(req) || undefined,
        getUserAgent(req) || undefined
      );
    } catch (loggingError) {
      console.error('Logging error:', loggingError);
    }

    res.json({ success: true, message: 'Time card deleted' });
  } catch (error) {
    console.error('Error deleting time card:', error);
    res.status(500).json({ error: 'Delete failed' });
  }
});
```

### 4. Log Bulk Operations

```typescript
// Example: Bulk approve time cards
router.post('/timecards/bulk-approve', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { timeCardIds } = req.body;
    const userId = req.user?.id;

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
    try {
      await logBulkOperation(
        firstTimeCard.restaurant_id,
        'BULK_APPROVAL',
        timeCardIds.map(id => BigInt(id)),
        userId,
        {
          approved_count: timeCardIds.length,
          approval_date: new Date().toISOString()
        },
        getIpAddress(req) || undefined,
        getUserAgent(req) || undefined
      );
    } catch (loggingError) {
      console.error('Logging error:', loggingError);
    }

    res.json({ success: true, message: `${timeCardIds.length} time cards approved` });
  } catch (error) {
    console.error('Error in bulk approval:', error);
    res.status(500).json({ error: 'Bulk approval failed' });
  }
});
```

### 5. Log System Operations

```typescript
// Example: Automatic overtime calculation
async function calculateOvertime(timeCardId: bigint) {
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

    // Log system operation
    try {
      await logSystemOperation(
        timeCard.restaurant_id,
        'OVERTIME_CALCULATION',
        {
          daily_overtime: dailyOvertime,
          weekly_overtime: weeklyOvertime,
          calculated_at: new Date().toISOString()
        },
        undefined, // No specific user for system operations
        'SYSTEM'
      );
    } catch (loggingError) {
      console.error('Logging error:', loggingError);
    }

  } catch (error) {
    console.error('Overtime calculation error:', error);
  }
}
```

## Available Logging Functions

### Employee Actions (PIN-based)
- `logTimeCardCreation()` - Log time card creation
- `logClockIn()` - Log clock in action
- `logClockOut()` - Log clock out action
- `logBreakOperation()` - Log break start/end

### Admin/Manager Actions
- `logTimeCardEdit()` - Log time card edits with before/after values
- `logTimeCardDeletion()` - Log time card deletions with recovery info
- `logTimeCardRestoration()` - Log time card restorations
- `logUserAction()` - Log any user action

### Bulk and System Operations
- `logBulkOperation()` - Log operations affecting multiple time cards
- `logSystemOperation()` - Log automated system operations

### Helper Functions
- `getIpAddress(req)` - Extract IP address from request
- `getUserAgent(req)` - Extract user agent from request

## Error Handling

All logging functions are wrapped in try-catch blocks to ensure that logging failures don't break your application:

```typescript
try {
  await logTimeCardEdit(/* parameters */);
} catch (loggingError) {
  console.error('Logging error:', loggingError);
  // Don't fail the request if logging fails
}
```

## Viewing Logs

You can view the logs by querying the `time_card_logs` table:

```sql
-- View all logs for a specific time card
SELECT * FROM time_card_logs 
WHERE time_card_id = 123 
ORDER BY created_at DESC;

-- View all employee actions
SELECT * FROM time_card_logs 
WHERE created_by_employee IS NOT NULL 
ORDER BY created_at DESC;

-- View all admin actions
SELECT * FROM time_card_logs 
WHERE created_by_user IS NOT NULL 
ORDER BY created_at DESC;

-- View logs by action type
SELECT * FROM time_card_logs 
WHERE action_type = 'CLOCK_IN' 
ORDER BY created_at DESC;
```

## Log Details

Each log entry includes:
- **Action Type** - What action was performed
- **Who Performed It** - Employee (PIN) or User (admin)
- **When** - Timestamp
- **IP Address** - Where the action came from
- **User Agent** - Browser/device information
- **Context Details** - JSON with specific action details
- **Reason** - Why the action was performed (for edits/deletions)

## Best Practices

1. **Always wrap logging in try-catch** - Logging failures shouldn't break your app
2. **Log after successful operations** - Only log when the main operation succeeds
3. **Include relevant context** - Add job IDs, pay rates, hours, etc. to action details
4. **Use appropriate action types** - Choose from the predefined list in the logging functions
5. **Handle null values** - Use `|| undefined` when passing IP/user agent to avoid TypeScript errors

## Testing

To test the logging system:

1. **Clock in/out** using the PIN pad interface
2. **Take breaks** using the break functionality
3. **Edit time cards** through admin interface
4. **Check the logs** in the database to verify everything is being recorded

The logging system is designed to be robust and won't interfere with your existing functionality while providing comprehensive audit trails for all time card actions. 