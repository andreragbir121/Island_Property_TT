import { body } from 'express-validator';

export const createLeaseRules = [
  body('unitId').isMongoId().withMessage('Valid unitId is required'),
  body('tenantId').isMongoId().withMessage('Valid tenantId is required'),
  body('startDate').isISO8601().withMessage('Valid startDate is required'),
  body('endDate').isISO8601().withMessage('Valid endDate is required'),
  body('monthlyRent').isFloat({ gt: 0 }).withMessage('Monthly rent must be greater than 0'),
  body('securityDeposit').optional().isFloat({ min: 0 }).withMessage('Security deposit must be 0 or greater'),
];

export const updateLeaseStatusRules = [
  body('status').isIn(['Active', 'Terminated', 'Expired']).withMessage('Invalid lease status'),
];