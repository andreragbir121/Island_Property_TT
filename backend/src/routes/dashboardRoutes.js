import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { getSummary } from '../controllers/dashboardController.js';

const router = Router();
router.use(protect);

router.get('/summary', getSummary);
router.get('/tenant', getSummary);
router.get('/manager', getSummary);
router.get('/admin', getSummary);

export default router;