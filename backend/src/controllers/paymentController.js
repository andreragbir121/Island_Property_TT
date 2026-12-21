import * as paymentService from '../services/paymentService.js';

export async function getPayments(req, res, next) {
  try {
    const payments = await paymentService.listPaymentsForUser(req.user);
    res.json({ success: true, data: payments });
  } catch (err) {
    next(err);
  }
}

export async function createPayment(req, res, next) {
  try {
    const payment = await paymentService.recordPayment(req.body, req.user._id);
    res.status(201).json({ success: true, data: payment });
  } catch (err) {
    next(err);
  }
}

export async function voidPayment(req, res, next) {
  try {
    const payment = await paymentService.voidPayment(req.params.id, req.body?.voidReason);
    res.json({ success: true, data: payment });
  } catch (err) {
    next(err);
  }
}