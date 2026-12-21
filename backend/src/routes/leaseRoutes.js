import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createLeaseRules, updateLeaseStatusRules } from '../validators/leaseValidators.js';
import { getLeases, createLease, setLeaseStatus } from '../controllers/leaseController.js';

const router = Router();
router.use(protect);

router.get('/', getLeases);
router.post('/', authorize('Property Manager', 'Administrator'), createLeaseRules, validate, createLease);
router.patch(
  '/:id/status',
  authorize('Property Manager', 'Administrator'),
  updateLeaseStatusRules,
  validate,
  setLeaseStatus
);

export default router;