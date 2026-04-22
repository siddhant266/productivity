// Users controller
// Handles fetching the two fixed users (User1, User2)

import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';

// GET /users - Get all users
export const getUsers = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    console.log('📋 Fetching all users...');

    const users = await prisma.user.findMany({
      orderBy: { id: 'asc' },
    });

    console.log(`✅ Found ${users.length} users`);

    res.json({
      success: true,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};
