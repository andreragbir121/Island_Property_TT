import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createPaymentRules, voidPaymentRules } from '../validators/paymentValidators.js';
import { getPayments, createPayment, voidPayment } from '../controllers/paymentController.js';

const router = Router();
router.use(protect);

router.get('/', getPayments);
router.post('/', authorize('Property Manager', 'Administrator'), createPaymentRules, validate, createPayment);
router.patch(
  '/:id/void',
  authorize('Property Manager', 'Administrator'),
  voidPaymentRules,
  validate,
  voidPayment
);

export default router;