import { body } from 'express-validator';

export const createApplicationRules = [
  body('unitId').isMongoId().withMessage('Valid unitId is required'),
  body('message').optional().trim().isLength({ max: 500 }).withMessage('Message must be 500 characters or fewer'),
];

export const updateApplicationStatusRules = [
  body('status')
    .isIn(['Submitted', 'Under review', 'Approved', 'Rejected', 'Withdrawn'])
    .withMessage('Invalid application status'),
];