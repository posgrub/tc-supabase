import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import restaurantsRouter from './routes/restaurants';
import userRestaurantAccessRouter from './routes/user-restaurant-access';
import restaurantSettingsRouter from './routes/restaurant-settings';
import laborGroupsRouter from './routes/labor-groups';
import skillsRouter from './routes/skills';
import terminationReasonsRouter from './routes/termination-reasons';
import jobsRouter from './routes/jobs';
import employeesRouter from './routes/employees';
import timecardsRouter from './routes/timecards';
import timeCardLogsRouter from './routes/time-card-logs';
import './autoClockoutScheduler';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

// Middleware
// CORS configuration for production
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use((req, res, next) => {
  if (["POST", "PUT", "PATCH"].includes(req.method)) {
    express.json()(req, res, next);
  } else {
    next();
  }
});

// Routes
app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/restaurants', restaurantsRouter);
app.use('/user-restaurant-access', userRestaurantAccessRouter);
app.use('/restaurant-settings', restaurantSettingsRouter);
app.use('/labor-groups', laborGroupsRouter);
app.use('/skills', skillsRouter);
app.use('/termination-reasons', terminationReasonsRouter);
app.use('/jobs', jobsRouter);
app.use('/employees', employeesRouter);
app.use('/timecards', timecardsRouter);
app.use('/time-card-logs', timeCardLogsRouter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Error handling middleware
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
}); 