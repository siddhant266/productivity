// Main server entry point
// Express + PostgreSQL + Prisma backend for Productivity Tracking App

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { prisma } from './config/prisma';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

// Route imports
import usersRouter from './routes/users';
import entriesRouter from './routes/entries';
import tasksRouter from './routes/tasks';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ──────────────────────────────────────────────────────────────

// CORS: Allow all origins (restrict in production)
app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Parse JSON bodies
app.use(express.json());

// Parse URL-encoded bodies
app.use(express.urlencoded({ extended: true }));

// Request logger
app.use((req, _res, next) => {
  console.log(`📨 ${req.method} ${req.path} - ${new Date().toISOString()}`);
  next();
});

// ─── Routes ──────────────────────────────────────────────────────────────────

// Health check
app.get('/health', (_req, res) => {
  res.json({
    success: true,
    message: 'Productivity API is running',
    timestamp: new Date().toISOString(),
  });
});

// API routes
app.use('/users', usersRouter);
app.use('/entries', entriesRouter);
app.use('/tasks', tasksRouter);

// ─── Error Handling ───────────────────────────────────────────────────────────

// 404 handler (must come after all routes)
app.use(notFoundHandler);

// Global error handler (must come last)
app.use(errorHandler);

// ─── Server Start ─────────────────────────────────────────────────────────────

async function main() {
  try {
    // Test DB connection
    console.log('🔌 Connecting to database...');
    await prisma.$connect();
    console.log('✅ Database connected successfully');

    // Start server
    app.listen(Number(PORT), '0.0.0.0', () => {
      console.log('');
      console.log('🚀 ═══════════════════════════════════════════');
      console.log(`🚀  Productivity API Server`);
      console.log(`🚀  Running on: http://localhost:${PORT}`);
      console.log(`🚀  Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log('🚀 ═══════════════════════════════════════════');
      console.log('');
      console.log('📍 Available endpoints:');
      console.log(`   GET  /health`);
      console.log(`   GET  /users`);
      console.log(`   GET  /entries?date=YYYY-MM-DD`);
      console.log(`   GET  /entries/calendar?month=YYYY-MM`);
      console.log(`   POST /entries`);
      console.log(`   PUT  /entries/:id`);
      console.log(`   GET  /tasks?entryId=...`);
      console.log(`   POST /tasks`);
      console.log(`   PUT  /tasks/:id`);
      console.log(`   DELETE /tasks/:id`);
      console.log('');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 SIGTERM received. Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('🛑 SIGINT received. Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

main();
