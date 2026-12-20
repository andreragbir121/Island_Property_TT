import { Router } from 'express';
import { body } from 'express-validator';
import MaintenanceRequest from '../models/MaintenanceRequest.js';
import Unit from '../models/Unit.js';
import Property from '../models/Property.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect);

// GET /api/v1/maintenance
router.get('/', authorize('Property Manager', 'Administrator'), async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'Property Manager') {
      const props = await Property.find({ managerId: req.user._id }).select('_id');
      const units = await Unit.find({ propertyId: { $in: props.map((p) => p._id) } }).select('_id');
      filter.unitId = { $in: units.map((u) => u._id) };
    }

    const requests = await MaintenanceRequest.find(filter)
      .populate('tenantId', 'name email')
      .populate('unitId', 'unitNumber')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: requests });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/maintenance (Tenant creates request)
router.post(
  '/',
  authorize('Tenant'),
  [
    body('unitId').isMongoId().withMessage('Valid unitId is required'),
    body('title').trim().isLength({ min: 5, max: 100 }).withMessage('Title must be 5–100 characters'),
    body('description').trim().isLength({ min: 20, max: 1000 }).withMessage('Description must be 20–1000 characters'),
    body('category').isIn(['Plumbing', 'Electrical', 'HVAC', 'Structural', 'Appliance', 'Other']).withMessage('Invalid category'),
    body('priority').optional().isIn(['Low', 'Medium', 'High', 'Urgent']),
  ],
  validate,
  async (req, res, next) => {
    try {
      const request = await MaintenanceRequest.create({
        unitId: req.body.unitId,
        tenantId: req.user._id,
        title: req.body.title,
        description: req.body.description,
        category: req.body.category,
        priority: req.body.priority || 'Medium',
      });
      res.status(201).json({ success: true, data: request });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/maintenance/:id/status
router.patch(
  '/:id/status',
  [body('status').isIn(['Open', 'Assigned', 'In progress', 'Resolved', 'Closed']).withMessage('Invalid status')],
  validate,
  async (req, res, next) => {
    try {
      const request = await MaintenanceRequest.findById(req.params.id);
      if (!request) return res.status(404).json({ success: false, error: 'Maintenance request not found' });

      // Tenants may only close their own resolved requests
      if (req.user.role === 'Tenant') {
        if (String(request.tenantId) !== String(req.user._id) || req.body.status !== 'Closed') {
          return res.status(403).json({ success: false, error: 'You may only close your own resolved requests' });
        }
      }

      request.status = req.body.status;
      await request.save();
      res.json({ success: true, data: request });
    } catch (err) {
      next(err);
    }
  }
);

export default router;