import { Router } from 'express';
import { body } from 'express-validator';
import User from '../models/User.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
const TT_PHONE_REGEX = /^(?:\+1[-.\s]?)?868[-.\s]?\d{3}[-.\s]?\d{4}$/;

router.use(protect);

// GET /api/v1/users/me
router.get('/me', (req, res) => {
  res.json({ success: true, data: req.user });
});

// PATCH /api/v1/users/me
router.patch(
  '/me',
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
    body('phone').optional().trim().matches(TT_PHONE_REGEX).withMessage('Use a valid T&T phone number'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const updates = {};
      if (req.body.name !== undefined) updates.name = req.body.name;
      if (req.body.phone !== undefined) updates.phone = req.body.phone;

      const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
      res.json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/users/me/password
router.patch(
  '/me/password',
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 8 })
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('New password must be 8+ characters with uppercase, lowercase, and a number'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const user = await User.findById(req.user._id).select('+password');
      if (!(await user.comparePassword(req.body.currentPassword))) {
        return res.status(400).json({ success: false, error: 'Current password is incorrect' });
      }
      user.password = req.body.newPassword;
      await user.save();
      res.json({ success: true, message: 'Password updated' });
    } catch (err) {
      next(err);
    }
  }
);

// Administrator-only routes

// GET /api/v1/users
router.get('/', authorize('Administrator'), async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/users (create Property Manager / staff / tenant)
router.post(
  '/',
  authorize('Administrator'),
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Enter a valid email address'),
    body('phone').trim().matches(TT_PHONE_REGEX).withMessage('Use a valid T&T phone number'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('role').isIn(['Tenant', 'Property Manager', 'Administrator']).withMessage('Invalid role'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const existing = await User.findOne({ email: req.body.email });
      if (existing) {
        return res.status(409).json({ success: false, error: 'Email is already in use' });
      }
      const user = await User.create(req.body);
      res.status(201).json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/users/:id/role
router.patch(
  '/:id/role',
  authorize('Administrator'),
  [body('role').isIn(['Tenant', 'Property Manager', 'Administrator']).withMessage('Invalid role')],
  validate,
  async (req, res, next) => {
    try {
      const user = await User.findByIdAndUpdate(
        req.params.id,
        { role: req.body.role },
        { new: true, runValidators: true }
      );
      if (!user) return res.status(404).json({ success: false, error: 'User not found' });
      res.json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }
);

// PATCH /api/v1/users/:id/status
router.patch(
  '/:id/status',
  authorize('Administrator'),
  [body('isActive').isBoolean().withMessage('isActive must be true or false')],
  validate,
  async (req, res, next) => {
    try {
      const user = await User.findByIdAndUpdate(
        req.params.id,
        { isActive: req.body.isActive },
        { new: true }
      );
      if (!user) return res.status(404).json({ success: false, error: 'User not found' });
      res.json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }
);

export default router;