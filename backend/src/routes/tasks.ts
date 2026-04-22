// Tasks routes
import { Router } from 'express';
import {
  getTasksByEntry,
  createTask,
  updateTask,
  deleteTask,
} from '../controllers/tasksController';

const router = Router();

// GET /tasks?entryId=...
router.get('/', getTasksByEntry);

// POST /tasks
router.post('/', createTask);

// PUT /tasks/:id
router.put('/:id', updateTask);

// DELETE /tasks/:id
router.delete('/:id', deleteTask);

export default router;
