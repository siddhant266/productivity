// Users routes
import { Router } from 'express';
import { getUsers } from '../controllers/usersController';

const router = Router();

// GET /users
router.get('/', getUsers);

export default router;
