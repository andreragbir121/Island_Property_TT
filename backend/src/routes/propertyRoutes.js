import { Router } from 'express';
import { body } from 'express-validator';
import Property, { REGIONS, PROPERTY_TYPES } from '../models/Property.js';
import Unit from '../models/Unit.js';
import Lease from '../models/Lease.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect, authorize('Property Manager', 'Administrator'));

// GET /api/v1/properties
router.get('/', async (req, res, next) => {
  try {
    const filter = req.user.role === 'Property Manager' ? { managerId: req.user._id } : {};
    const properties = await Property.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: properties });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/properties
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Property name is required'),
    body('address').trim().notEmpty().withMessage('Address is required'),
    body('region').isIn(REGIONS).withMessage('Invalid region'),
    body('type').isIn(PROPERTY_TYPES).withMessage('Invalid property type'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const property = await Property.create({
        ...req.body,
        managerId: req.user._id,
      });
      res.status(201).json({ success: true, data: property });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/v1/properties/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const units = await Unit.find({ propertyId: req.params.id }).select('_id');
    const unitIds = units.map((u) => u._id);

    const activeLease = await Lease.findOne({ unitId: { $in: unitIds }, status: 'Active' });
    if (activeLease) {
      return res.status(409).json({
        success: false,
        error: 'Cannot delete a property with active leases',
      });
    }

    await Unit.deleteMany({ propertyId: req.params.id });
    const deleted = await Property.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ success: false, error: 'Property not found' });
    res.json({ success: true, message: 'Property deleted' });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/properties/:id/units
router.post(
  '/:id/units',
  [
    body('unitNumber').trim().notEmpty().withMessage('Unit number is required'),
    body('bedrooms').isInt({ min: 0, max: 10 }).withMessage('Bedrooms must be 0–10'),
    body('bathrooms').isInt({ min: 0, max: 10 }).withMessage('Bathrooms must be 0–10'),
    body('monthlyRent').isFloat({ gt: 0 }).withMessage('Monthly rent must be greater than 0'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const unit = await Unit.create({
        ...req.body,
        propertyId: req.params.id,
      });
      res.status(201).json({ success: true, data: unit });
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({ success: false, error: 'Unit number already exists for this property' });
      }
      next(err);
    }
  }
);

// DELETE /api/v1/properties/:propertyId/units/:unitId
router.delete('/:propertyId/units/:unitId', async (req, res, next) => {
  try {
    const activeLease = await Lease.findOne({ unitId: req.params.unitId, status: 'Active' });
    if (activeLease) {
      return res.status(409).json({ success: false, error: 'Cannot delete a unit with an active lease' });
    }
    const deleted = await Unit.findOneAndDelete({
      _id: req.params.unitId,
      propertyId: req.params.propertyId,
    });
    if (!deleted) return res.status(404).json({ success: false, error: 'Unit not found' });
    res.json({ success: true, message: 'Unit deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;