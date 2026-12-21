import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { getUnits } from '../controllers/unitController.js';

const router = Router();
router.use(protect, authorize('Property Manager', 'Administrator'));

router.get('/', getUnits);

export default router;