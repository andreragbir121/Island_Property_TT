import { body } from 'express-validator';
import { REGIONS, PROPERTY_TYPES } from '../models/Property.js';

export const createPropertyRules = [
  body('name').trim().notEmpty().withMessage('Property name is required'),
  body('address').trim().notEmpty().withMessage('Address is required'),
  body('region').isIn(REGIONS).withMessage('Invalid region'),
  body('type').isIn(PROPERTY_TYPES).withMessage('Invalid property type'),
];

export const createUnitRules = [
  body('unitNumber').trim().notEmpty().withMessage('Unit number is required'),
  body('bedrooms').isInt({ min: 0, max: 10 }).withMessage('Bedrooms must be 0–10'),
  body('bathrooms').isInt({ min: 0, max: 10 }).withMessage('Bathrooms must be 0–10'),
  body('monthlyRent').isFloat({ gt: 0 }).withMessage('Monthly rent must be greater than 0'),
];