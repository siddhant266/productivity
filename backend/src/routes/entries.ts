// Entries routes
import { Router } from 'express';
import {
  getEntriesByDate,
  getCalendarData,
  createEntry,
  updateEntry,
} from '../controllers/entriesController';

const router = Router();

// GET /entries?date=YYYY-MM-DD
router.get('/', getEntriesByDate);

// GET /entries/calendar?month=YYYY-MM
router.get('/calendar', getCalendarData);

// POST /entries
router.post('/', createEntry);

// PUT /entries/:id
router.put('/:id', updateEntry);

export default router;
