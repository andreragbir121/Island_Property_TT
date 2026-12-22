import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createApplicationRules,
  updateApplicationStatusRules,
} from '../validators/applicationValidators.js';
import {
  getApplications,
  createApplication,
  setApplicationStatus,
} from '../controllers/applicationController.js';

const router = Router();
router.use(protect);

router.get('/', getApplications);
router.post('/', authorize('Tenant'), createApplicationRules, validate, createApplication);
router.patch(
  '/:id/status',
  authorize('Property Manager', 'Administrator'),
  updateApplicationStatusRules,
  validate,
  setApplicationStatus
);
router.patch(
  '/:id/review',
  authorize('Property Manager', 'Administrator'),
  updateApplicationStatusRules,
  validate,
  setApplicationStatus
);

export default router;