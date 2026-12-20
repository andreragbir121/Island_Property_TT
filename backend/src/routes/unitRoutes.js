import { Router } from 'express';
import Unit from '../models/Unit.js';
import Property from '../models/Property.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();
router.use(protect, authorize('Property Manager', 'Administrator'));

// GET /api/v1/units
router.get('/', async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'Property Manager') {
      const props = await Property.find({ managerId: req.user._id }).select('_id');
      filter.propertyId = { $in: props.map((p) => p._id) };
    }
    const units = await Unit.find(filter)
      .populate('propertyId', 'name region type')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: units });
  } catch (err) {
    next(err);
  }
});

export default router;