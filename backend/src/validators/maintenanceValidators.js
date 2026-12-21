import { body } from 'express-validator';

export const createMaintenanceRules = [
  body('unitId').isMongoId().withMessage('Valid unitId is required'),
  body('title').trim().isLength({ min: 3, max: 120 }).withMessage('Title must be 3–120 characters'),
  body('description').trim().isLength({ min: 5, max: 1000 }).withMessage('Description must be 5–1000 characters'),
  body('priority').optional().isIn(['Low', 'Medium', 'High', 'Emergency']).withMessage('Invalid priority'),
];

export const updateMaintenanceStatusRules = [
  body('status').isIn(['Open', 'In Progress', 'Resolved', 'Closed']).withMessage('Invalid status'),
  body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes must be 500 characters or fewer'),
];