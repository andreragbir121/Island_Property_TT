import { body } from 'express-validator';

export const createApplicationRules = [
  body('unitId').isMongoId().withMessage('Valid unitId is required'),
  body('monthlyIncome').optional().isFloat({ min: 0 }).withMessage('Monthly income must be 0 or greater'),
  body('moveInDate').optional().isISO8601().withMessage('Enter a valid move-in date'),
  body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes must be 500 characters or fewer'),
];

export const updateApplicationStatusRules = [
  body('status').isIn(['Pending', 'Approved', 'Rejected']).withMessage('Invalid application status'),
  body('reviewNotes').optional().trim().isLength({ max: 500 }).withMessage('Review notes must be 500 characters or fewer'),
];