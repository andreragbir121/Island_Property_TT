import { Router } from 'express';
import { body } from 'express-validator';
import Payment from '../models/Payment.js';
import Lease from '../models/Lease.js';
import Unit from '../models/Unit.js';
import Property from '../models/Property.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect, authorize('Property Manager', 'Administrator'));

// GET /api/v1/payments
router.get('/', async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'Property Manager') {
      const props = await Property.find({ managerId: req.user._id }).select('_id');
      const units = await Unit.find({ propertyId: { $in: props.map((p) => p._id) } }).select('_id');
      const leases = await Lease.find({ unitId: { $in: units.map((u) => u._id) } }).select('_id');
      filter.leaseId = { $in: leases.map((l) => l._id) };
    }

    const payments = await Payment.find(filter)
      .populate('tenantId', 'name email')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: payments });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/payments
router.post(
  '/',
  [
    body('leaseId').isMongoId().withMessage('Valid leaseId is required'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than 0'),
    body('period').matches(/^\d{4}-(0[1-9]|1[0-2])$/).withMessage('Period must be YYYY-MM'),
    body('method').isIn(['Cash', 'Bank transfer', 'Cheque']).withMessage('Invalid payment method'),
    body('reference').optional().trim().isLength({ max: 80 }),
  ],
  validate,
  async (req, res, next) => {
    try {
      const lease = await Lease.findById(req.body.leaseId);
      if (!lease) return res.status(404).json({ success: false, error: 'Lease not found' });

      const payment = await Payment.create({
        leaseId: lease._id,
        tenantId: lease.tenantId,
        amount: req.body.amount,
        period: req.body.period,
        method: req.body.method,
        reference: req.body.reference || '',
        recordedBy: req.user._id,
      });

      res.status(201).json({ success: true, data: payment });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/payments/:id/void
router.patch(
  '/:id/void',
  [body('reason').trim().notEmpty().withMessage('Void reason is required')],
  validate,
  async (req, res, next) => {
    try {
      const payment = await Payment.findById(req.params.id);
      if (!payment) return res.status(404).json({ success: false, error: 'Payment not found' });

      if (payment.isVoided) {
        return res.status(400).json({ success: false, error: 'Payment is already voided' });
      }

      payment.isVoided = true;
      payment.voidReason = req.body.reason;
      payment.voidedAt = new Date();
      await payment.save();

      res.json({ success: true, data: payment });
    } catch (err) {
      next(err);
    }
  }
);

export default router;