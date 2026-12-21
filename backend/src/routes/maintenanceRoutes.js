import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createMaintenanceRules,
  updateMaintenanceStatusRules,
} from '../validators/maintenanceValidators.js';
import {
  getRequests,
  createRequest,
  setRequestStatus,
} from '../controllers/maintenanceController.js';

const router = Router();
router.use(protect);

router.get('/', getRequests);
router.post('/', authorize('Tenant'), createMaintenanceRules, validate, createRequest);
router.patch(
  '/:id/status',
  authorize('Property Manager', 'Administrator'),
  updateMaintenanceStatusRules,
  validate,
  setRequestStatus
);

export default router;