// Entries controller
// Handles CRUD operations for daily productivity entries

import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { createError } from '../middleware/errorHandler';

// GET /entries?date=YYYY-MM-DD
// Returns entries for both users on a given date
export const getEntriesByDate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { date } = req.query;

    if (!date || typeof date !== 'string') {
      throw createError('Date query parameter is required (YYYY-MM-DD)', 400);
    }

    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      throw createError('Invalid date format. Use YYYY-MM-DD', 400);
    }

    console.log(`📅 Fetching entries for date: ${date}`);

    const entries = await prisma.entry.findMany({
      where: { date },
      include: {
        user: true,
        tasks: {
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { userId: 'asc' },
    });

    console.log(`✅ Found ${entries.length} entries for ${date}`);

    res.json({
      success: true,
      data: entries,
    });
  } catch (error) {
    next(error);
  }
};

// GET /entries/calendar?month=YYYY-MM
// Returns all dates that have entries in a given month (for calendar highlights)
export const getCalendarData = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { month } = req.query;

    if (!month || typeof month !== 'string') {
      throw createError('Month query parameter is required (YYYY-MM)', 400);
    }

    console.log(`📆 Fetching calendar data for month: ${month}`);

    // Get all entries that start with this month
    const entries = await prisma.entry.findMany({
      where: {
        date: {
          startsWith: month,
        },
      },
      select: {
        date: true,
        userId: true,
        hours: true,
        user: {
          select: { name: true },
        },
      },
    });

    // Group by date
    const calendarMap: Record<
      string,
      { userId: number; userName: string; hours: number }[]
    > = {};

    for (const entry of entries) {
      if (!calendarMap[entry.date]) {
        calendarMap[entry.date] = [];
      }
      calendarMap[entry.date].push({
        userId: entry.userId,
        userName: entry.user.name,
        hours: entry.hours,
      });
    }

    console.log(`✅ Found data for ${Object.keys(calendarMap).length} dates`);

    res.json({
      success: true,
      data: calendarMap,
    });
  } catch (error) {
    next(error);
  }
};

// POST /entries
// Create a new entry for a user on a date
export const createEntry = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { date, userId, hours, remark } = req.body;

    // Validation
    if (!date || !userId) {
      throw createError('date and userId are required', 400);
    }

    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      throw createError('Invalid date format. Use YYYY-MM-DD', 400);
    }

    if (hours !== undefined && (hours < 0 || hours > 24)) {
      throw createError('Hours must be between 0 and 24', 400);
    }

    console.log(`➕ Creating entry for userId=${userId} on date=${date}`);

    // Check if user exists
    const user = await prisma.user.findUnique({ where: { id: Number(userId) } });
    if (!user) {
      throw createError(`User with id ${userId} not found`, 404);
    }

    // Upsert: create or update if already exists
    const entry = await prisma.entry.upsert({
      where: {
        date_userId: {
          date,
          userId: Number(userId),
        },
      },
      update: {
        hours: hours !== undefined ? Number(hours) : undefined,
        remark: remark !== undefined ? String(remark) : undefined,
      },
      create: {
        date,
        userId: Number(userId),
        hours: hours !== undefined ? Number(hours) : 0,
        remark: remark !== undefined ? String(remark) : '',
      },
      include: {
        user: true,
        tasks: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    console.log(`✅ Entry created/updated: id=${entry.id}`);

    res.status(201).json({
      success: true,
      data: entry,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /entries/:id
// Update hours and/or remark for an existing entry
export const updateEntry = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { hours, remark } = req.body;

    console.log(`✏️  Updating entry id=${id}`);

    // Check if entry exists
    const existing = await prisma.entry.findUnique({
      where: { id: Number(id) },
    });
    if (!existing) {
      throw createError(`Entry with id ${id} not found`, 404);
    }

    if (hours !== undefined && (Number(hours) < 0 || Number(hours) > 24)) {
      throw createError('Hours must be between 0 and 24', 400);
    }

    const entry = await prisma.entry.update({
      where: { id: Number(id) },
      data: {
        ...(hours !== undefined && { hours: Number(hours) }),
        ...(remark !== undefined && { remark: String(remark) }),
      },
      include: {
        user: true,
        tasks: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    console.log(`✅ Entry updated: id=${entry.id}`);

    res.json({
      success: true,
      data: entry,
    });
  } catch (error) {
    next(error);
  }
};
