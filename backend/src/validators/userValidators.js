import { body } from 'express-validator';

const TT_PHONE_REGEX = /^(?:\+1[-.\s]?)?868[-.\s]?\d{3}[-.\s]?\d{4}$/;
const ROLES = ['Tenant', 'Property Manager', 'Administrator'];

export const updateProfileRules = [
  body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
  body('phone').optional().trim().matches(TT_PHONE_REGEX).withMessage('Use a valid T&T phone number'),
];

export const changePasswordRules = [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 8 })
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must be 8+ characters with uppercase, lowercase, and a number'),
];

export const createUserRules = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
  body('email').isEmail().normalizeEmail().withMessage('Enter a valid email address'),
  body('phone').trim().matches(TT_PHONE_REGEX).withMessage('Use a valid T&T phone number'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('role').isIn(ROLES).withMessage('Invalid role'),
];

export const updateRoleRules = [
  body('role').isIn(ROLES).withMessage('Invalid role'),
];

export const updateStatusRules = [
  body('isActive').isBoolean().withMessage('isActive must be true or false'),
];