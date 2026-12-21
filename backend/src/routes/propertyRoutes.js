import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createPropertyRules, createUnitRules } from '../validators/propertyValidators.js';
import {
  getProperties,
  createProperty,
  deleteProperty,
  addUnit,
  deleteUnit,
} from '../controllers/propertyController.js';

const router = Router();
router.use(protect, authorize('Property Manager', 'Administrator'));

router.get('/', getProperties);
router.post('/', createPropertyRules, validate, createProperty);
router.delete('/:id', deleteProperty);
router.post('/:id/units', createUnitRules, validate, addUnit);
router.delete('/:propertyId/units/:unitId', deleteUnit);

export default router;