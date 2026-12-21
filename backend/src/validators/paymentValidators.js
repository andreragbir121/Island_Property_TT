import { body } from 'express-validator';

export const createPaymentRules = [
  body('leaseId').isMongoId().withMessage('Valid leaseId is required'),
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than 0'),
  body('paymentDate').optional().isISO8601().withMessage('Enter a valid payment date'),
  body('method')
    .isIn(['Bank Transfer', 'Cash', 'Cheque', 'Online', 'Card'])
    .withMessage('Invalid payment method'),
  body('reference').optional().trim().isLength({ max: 100 }).withMessage('Reference must be 100 characters or fewer'),
  body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes must be 500 characters or fewer'),
];

export const voidPaymentRules = [
  body('voidReason').optional().trim().isLength({ max: 300 }).withMessage('Reason must be 300 characters or fewer'),
];