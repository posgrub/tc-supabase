import cron from 'node-cron';
import axios from 'axios';
import { PrismaClient } from '@prisma/client';
import fs from 'fs';

const prisma = new PrismaClient();

// Helper to get the latest token from file or .env
function getToken() {
  try {
    return fs.readFileSync('auto_token.txt', 'utf8').trim();
  } catch {
    return process.env.AUTO_CLOCKOUT_TOKEN || '';
  }
}

// Helper to get current time in a specific timezone as HH:mm
function getCurrentTimeInTimeZone(timeZone: string): string {
  const now = new Date();
  return now.toLocaleTimeString('en-US', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
}

// Helper to compare times as HH:mm
function isTimeToClockOut(current: string, target: string): boolean {
  // Allow a 10-minute window for the cron interval
  const [curHour, curMin] = current.split(':').map(Number);
  const [tarHour, tarMin] = target.split(':').map(Number);
  const curTotal = curHour * 60 + curMin;
  const tarTotal = tarHour * 60 + tarMin;
  return curTotal >= tarTotal && curTotal < tarTotal + 10;
}

// Run every 3 minutes for testing
cron.schedule('*/3 * * * *', async () => {
  const cronStart = new Date();
  console.log(`[AutoClockout] Cron run at ${cronStart.toISOString()}`);
  try {
    const restaurants = await prisma.restaurant_settings.findMany({
      select: {
        restaurant_id: true,
        automatic_clock_out: true,
        time_zone: true
      }
    });
    for (const r of restaurants) {
      if (!r.automatic_clock_out || !r.time_zone) {
        console.log(`[AutoClockout] Skipping restaurant ${r.restaurant_id}: missing automatic_clock_out or time_zone.`);
        continue;
      }
      const timeZone = r.time_zone.replace('_', '/');
      // Robustly extract HH:mm from automatic_clock_out
      let autoClockOut = '';
      if (typeof r.automatic_clock_out === 'string') {
        autoClockOut = (r.automatic_clock_out as string).slice(0,5); // 'HH:mm'
      } else if (r.automatic_clock_out instanceof Date) {
        const h = r.automatic_clock_out.getHours().toString().padStart(2, '0');
        const m = r.automatic_clock_out.getMinutes().toString().padStart(2, '0');
        autoClockOut = `${h}:${m}`;
      } else if (typeof r.automatic_clock_out === 'object' && r.automatic_clock_out !== null && 'toISOString' in r.automatic_clock_out) {
        // Fallback for objects with toISOString (e.g., some DB drivers)
        const dateObj = new Date((r.automatic_clock_out as any).toISOString());
        const h = dateObj.getHours().toString().padStart(2, '0');
        const m = dateObj.getMinutes().toString().padStart(2, '0');
        autoClockOut = `${h}:${m}`;
      } else {
        console.log(`[AutoClockout] Could not parse automatic_clock_out for restaurant ${r.restaurant_id}`);
        continue;
      }
      const now = getCurrentTimeInTimeZone(timeZone);
      console.log(`[AutoClockout] Checking restaurant ${r.restaurant_id}: now=${now}, autoClockOut=${autoClockOut}, timeZone=${timeZone}`);
      if (isTimeToClockOut(now, autoClockOut)) {
        console.log(`[AutoClockout] Attempting clock-out for restaurant ${r.restaurant_id} at ${now} (${timeZone})`);
        try {
          const res = await axios.post(`http://localhost:3000/timecards/clockout-all/${r.restaurant_id}`, {}, {
            headers: { Authorization: `Bearer ${getToken()}` }
          });
          console.log(`[AutoClockout] Success for restaurant ${r.restaurant_id}:`, res.data);
        } catch (err: any) {
          console.error(`[AutoClockout] Failed for restaurant ${r.restaurant_id}:`, err.response?.data || err.message);
        }
      }
    }
  } catch (err) {
    console.error('[AutoClockout] Scheduler error:', err);
  }
});

console.log('[AutoClockout] Scheduler initialized. Will check every 3 minutes.'); 