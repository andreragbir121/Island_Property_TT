import { Router } from 'express';
import { body } from 'express-validator';
import Application from '../models/Application.js';
import Unit from '../models/Unit.js';
import Property from '../models/Property.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect);

// POST /api/v1/applications (Tenant applies for a vacant unit)
router.post(
  '/',
  authorize('Tenant'),
  [
    body('unitId').isMongoId().withMessage('Valid unitId is required'),
    body('message').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  async (req, res, next) => {
    try {
      const unit = await Unit.findById(req.body.unitId);
      if (!unit || unit.status !== 'Vacant') {
        return res.status(400).json({ success: false, error: 'Unit is not available for application' });
      }

      const duplicate = await Application.findOne({
        unitId: req.body.unitId,
        tenantId: req.user._id,
        status: { $in: ['Submitted', 'Under review'] },
      });
      if (duplicate) {
        return res.status(409).json({ success: false, error: 'You already have an active application for this unit' });
      }

      const application = await Application.create({
        unitId: req.body.unitId,
        tenantId: req.user._id,
        message: req.body.message || '',
      });

      res.status(201).json({ success: true, data: application });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/applications/my (Tenant views own applications)
router.get('/my', authorize('Tenant'), async (req, res, next) => {
  try {
    const applications = await Application.find({ tenantId: req.user._id })
      .populate('unitId', 'unitNumber monthlyRent')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: applications });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/applications/:id/withdraw (Tenant withdraws application)
router.patch('/:id/withdraw', authorize('Tenant'), async (req, res, next) => {
  try {
    const appDoc = await Application.findOne({ _id: req.params.id, tenantId: req.user._id });
    if (!appDoc) return res.status(404).json({ success: false, error: 'Application not found' });

    if (!['Submitted', 'Under review'].includes(appDoc.status)) {
      return res.status(400).json({ success: false, error: 'Application can no longer be withdrawn' });
    }

    appDoc.status = 'Withdrawn';
    await appDoc.save();
    res.json({ success: true, data: appDoc });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/applications (Manager / Admin)
router.get('/', authorize('Property Manager', 'Administrator'), async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'Property Manager') {
      const props = await Property.find({ managerId: req.user._id }).select('_id');
      const units = await Unit.find({ propertyId: { $in: props.map((p) => p._id) } }).select('_id');
      filter.unitId = { $in: units.map((u) => u._id) };
    }

    const applications = await Application.find(filter)
      .populate('tenantId', 'name email phone')
      .populate('unitId', 'unitNumber monthlyRent')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: applications });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/applications/:id/review (Manager / Admin)
router.patch(
  '/:id/review',
  authorize('Property Manager', 'Administrator'),
  [body('status').isIn(['Under review', 'Approved', 'Rejected']).withMessage('Invalid status')],
  validate,
  async (req, res, next) => {
    try {
      const appDoc = await Application.findById(req.params.id);
      if (!appDoc) return res.status(404).json({ success: false, error: 'Application not found' });

      appDoc.status = req.body.status;
      appDoc.reviewedBy = req.user._id;
      appDoc.reviewedAt = new Date();
      await appDoc.save();

      res.json({ success: true, data: appDoc });
    } catch (err) {
      next(err);
    }
  }
);

export default router;