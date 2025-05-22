import cron from 'node-cron';
import { PrismaClient } from '@prisma/client';
import axios from 'axios';

const prisma = new PrismaClient();

// Replace this with a secure admin token or internal logic if needed
const ADMIN_TOKEN = process.env.AUTO_CLOCKOUT_ADMIN_TOKEN || '<YOUR_ADMIN_TOKEN>';

async function scheduleAllRestaurants() {
  const restaurants = await prisma.restaurant_settings.findMany({
    select: { restaurant_id: true, automatic_clock_out: true, time_zone: true }
  });

  restaurants.forEach(({ restaurant_id, automatic_clock_out, time_zone }) => {
    if (!automatic_clock_out) return;

    // automatic_clock_out is a Date object with time only (e.g., 23:59:00)
    const [hour, minute] = [
      automatic_clock_out.getHours(),
      automatic_clock_out.getMinutes()
    ];

    // Build cron string: 'm h * * *'
    const cronTime = `${minute} ${hour} * * *`;

    // Schedule the job in the restaurant's timezone
    cron.schedule(
      cronTime,
      async () => {
        try {
          await axios.post(
            `http://localhost:3001/timecards/clockout-all/${restaurant_id}`,
            {},
            { headers: { Authorization: `Bearer ${ADMIN_TOKEN}` } }
          );
          console.log(
            `[AutoClockout] Ran for restaurant ${restaurant_id} at ${hour}:${minute} (${time_zone})`
          );
        } catch (err) {
          console.error(`[AutoClockout] Error for restaurant ${restaurant_id}:`, err);
        }
      },
      {
        timezone: time_zone.replace('_', '/')
      }
    );

    console.log(
      `[AutoClockout] Scheduled for restaurant ${restaurant_id} at ${hour}:${minute} (${time_zone})`
    );
  });
}

scheduleAllRestaurants(); 