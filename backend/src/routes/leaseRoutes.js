import { Router } from 'express';
import { body } from 'express-validator';
import Lease from '../models/Lease.js';
import Unit from '../models/Unit.js';
import Property from '../models/Property.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect, authorize('Property Manager', 'Administrator'));

// GET /api/v1/leases
router.get('/', async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'Property Manager') {
      const props = await Property.find({ managerId: req.user._id }).select('_id');
      const units = await Unit.find({ propertyId: { $in: props.map((p) => p._id) } }).select('_id');
      filter.unitId = { $in: units.map((u) => u._id) };
    }

    const leases = await Lease.find(filter)
      .populate('tenantId', 'name email phone')
      .populate('unitId', 'unitNumber monthlyRent propertyId')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: leases });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/leases
router.post(
  '/',
  [
    body('unitId').isMongoId().withMessage('Valid unitId is required'),
    body('tenantId').isMongoId().withMessage('Valid tenantId is required'),
    body('startDate').isISO8601().withMessage('Valid startDate is required'),
    body('endDate').isISO8601().withMessage('Valid endDate is required'),
    body('monthlyRent').isFloat({ gt: 0 }).withMessage('Monthly rent must be greater than 0'),
    body('securityDeposit').optional().isFloat({ min: 0 }),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { unitId, tenantId, startDate, endDate, monthlyRent, securityDeposit = 0, status = 'Draft' } = req.body;

      // Prevent overlapping active leases on the same unit
      const overlap = await Lease.findOne({
        unitId,
        status: 'Active',
        startDate: { $lte: new Date(endDate) },
        endDate: { $gte: new Date(startDate) },
      });
      if (overlap && status === 'Active') {
        return res.status(409).json({ success: false, error: 'Unit already has an overlapping active lease' });
      }

      const lease = await Lease.create({
        unitId,
        tenantId,
        startDate,
        endDate,
        monthlyRent,
        securityDeposit,
        status,
      });

      if (status === 'Active') {
        await Unit.findByIdAndUpdate(unitId, { status: 'Occupied' });
      }

      res.status(201).json({ success: true, data: lease });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/leases/:id/status
router.patch(
  '/:id/status',
  [body('status').isIn(['Draft', 'Active', 'Expired', 'Terminated']).withMessage('Invalid lease status')],
  validate,
  async (req, res, next) => {
    try {
      const lease = await Lease.findById(req.params.id);
      if (!lease) return res.status(404).json({ success: false, error: 'Lease not found' });

      if (req.body.status === 'Active') {
        const overlap = await Lease.findOne({
          _id: { $ne: lease._id },
          unitId: lease.unitId,
          status: 'Active',
          startDate: { $lte: lease.endDate },
          endDate: { $gte: lease.startDate },
        });
        if (overlap) {
          return res.status(409).json({ success: false, error: 'Another active lease overlaps these dates' });
        }
        await Unit.findByIdAndUpdate(lease.unitId, { status: 'Occupied' });
      } else if (['Terminated', 'Expired'].includes(req.body.status)) {
        await Unit.findByIdAndUpdate(lease.unitId, { status: 'Vacant' });
      }

      lease.status = req.body.status;
      await lease.save();
      res.json({ success: true, data: lease });
    } catch (err) {
      next(err);
    }
  }
);

export default router;