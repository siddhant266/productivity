// Tasks controller
// Handles CRUD operations for Notion-style tasks within an entry

import { Request, Response, NextFunction } from 'express';
import { TaskStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { createError } from '../middleware/errorHandler';

// GET /tasks?entryId=...
// Returns all tasks for a given entry
export const getTasksByEntry = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { entryId } = req.query;

    if (!entryId) {
      throw createError('entryId query parameter is required', 400);
    }

    console.log(`📋 Fetching tasks for entryId=${entryId}`);

    const tasks = await prisma.task.findMany({
      where: { entryId: Number(entryId) },
      orderBy: { createdAt: 'asc' },
    });

    console.log(`✅ Found ${tasks.length} tasks for entryId=${entryId}`);

    res.json({
      success: true,
      data: tasks,
    });
  } catch (error) {
    next(error);
  }
};

// POST /tasks
// Create a new task for an entry
export const createTask = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { entryId, title, status } = req.body;

    if (!entryId || !title) {
      throw createError('entryId and title are required', 400);
    }

    if (title.trim().length === 0) {
      throw createError('Task title cannot be empty', 400);
    }

    // Validate status if provided
    const validStatuses = ['NOT_STARTED', 'IN_PROGRESS', 'DONE'];
    if (status && !validStatuses.includes(status)) {
      throw createError(`Invalid status. Must be one of: ${validStatuses.join(', ')}`, 400);
    }

    console.log(`➕ Creating task for entryId=${entryId}: "${title}"`);

    // Check if entry exists
    const entry = await prisma.entry.findUnique({
      where: { id: Number(entryId) },
    });
    if (!entry) {
      throw createError(`Entry with id ${entryId} not found`, 404);
    }

    const task = await prisma.task.create({
      data: {
        entryId: Number(entryId),
        title: title.trim(),
        status: (status as TaskStatus) || TaskStatus.NOT_STARTED,
      },
    });

    console.log(`✅ Task created: id=${task.id}, title="${task.title}"`);

    res.status(201).json({
      success: true,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /tasks/:id
// Update a task's title and/or status
export const updateTask = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, status } = req.body;

    console.log(`✏️  Updating task id=${id}`);

    // Check if task exists
    const existing = await prisma.task.findUnique({
      where: { id: Number(id) },
    });
    if (!existing) {
      throw createError(`Task with id ${id} not found`, 404);
    }

    // Validate status if provided
    const validStatuses = ['NOT_STARTED', 'IN_PROGRESS', 'DONE'];
    if (status && !validStatuses.includes(status)) {
      throw createError(`Invalid status. Must be one of: ${validStatuses.join(', ')}`, 400);
    }

    if (title !== undefined && title.trim().length === 0) {
      throw createError('Task title cannot be empty', 400);
    }

    const task = await prisma.task.update({
      where: { id: Number(id) },
      data: {
        ...(title !== undefined && { title: title.trim() }),
        ...(status !== undefined && { status: status as TaskStatus }),
      },
    });

    console.log(`✅ Task updated: id=${task.id}, status="${task.status}"`);

    res.json({
      success: true,
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /tasks/:id
// Delete a task
export const deleteTask = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    console.log(`🗑️  Deleting task id=${id}`);

    // Check if task exists
    const existing = await prisma.task.findUnique({
      where: { id: Number(id) },
    });
    if (!existing) {
      throw createError(`Task with id ${id} not found`, 404);
    }

    await prisma.task.delete({
      where: { id: Number(id) },
    });

    console.log(`✅ Task deleted: id=${id}`);

    res.json({
      success: true,
      message: `Task ${id} deleted successfully`,
    });
  } catch (error) {
    next(error);
  }
};
