import { Router } from 'express';
import { body } from 'express-validator';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
const TT_PHONE_REGEX = /^(?:\+1[-.\s]?)?868[-.\s]?\d{3}[-.\s]?\d{4}$/;

function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

// POST /api/v1/auth/register
router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2–80 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Enter a valid email address'),
    body('phone').trim().matches(TT_PHONE_REGEX).withMessage('Use a valid T&T phone number (e.g., 868-555-1234)'),
    body('password')
      .isLength({ min: 8 })
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('Password must be 8+ characters with uppercase, lowercase, and a number'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { name, email, phone, password } = req.body;
      const existing = await User.findOne({ email });
      if (existing) {
        return res.status(409).json({ success: false, error: 'Email is already registered' });
      }

      const user = await User.create({
        name,
        email,
        phone,
        password,
        role: 'Tenant',
      });

      const token = signToken(user._id);
      res.status(201).json({ success: true, data: { token, user } });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/auth/login
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Enter a valid email address'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const user = await User.findOne({ email }).select('+password');

      if (!user || !user.isActive || !(await user.comparePassword(password))) {
        return res.status(401).json({ success: false, error: 'Invalid email or password' });
      }

      const token = signToken(user._id);
      res.json({ success: true, data: { token, user: user.toJSON() } });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/auth/me
router.get('/me', protect, (req, res) => {
  res.json({ success: true, data: req.user });
});

export default router;