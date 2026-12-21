import Payment from '../models/Payment.js';
import Lease from '../models/Lease.js';
import Unit from '../models/Unit.js';
import Property from '../models/Property.js';

function createError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export async function listPaymentsForUser(user) {
  const filter = {};
  if (user.role === 'Tenant') {
    const leases = await Lease.find({ tenantId: user._id }).select('_id');
    filter.leaseId = { $in: leases.map((l) => l._id) };
  } else if (user.role === 'Property Manager') {
    const props = await Property.find({ managerId: user._id }).select('_id');
    const units = await Unit.find({ propertyId: { $in: props.map((p) => p._id) } }).select('_id');
    const leases = await Lease.find({ unitId: { $in: units.map((u) => u._id) } }).select('_id');
    filter.leaseId = { $in: leases.map((l) => l._id) };
  }

  return Payment.find(filter)
    .populate({
      path: 'leaseId',
      populate: [
        { path: 'tenantId', select: 'name email phone' },
        { path: 'unitId', populate: { path: 'propertyId', select: 'name region' } },
      ],
    })
    .sort({ paymentDate: -1, createdAt: -1 });
}

export async function recordPayment(payload, recordedBy) {
  const lease = await Lease.findById(payload.leaseId);
  if (!lease) throw createError('Lease not found', 404);

  return Payment.create({
    ...payload,
    tenantId: lease.tenantId,
    recordedBy,
  });
}

export async function voidPayment(paymentId, voidReason) {
  const payment = await Payment.findById(paymentId);
  if (!payment) throw createError('Payment not found', 404);
  if (payment.isVoided) {
    throw createError('Payment is already voided', 409);
  }

  payment.isVoided = true;
  payment.voidedAt = new Date();
  if (voidReason) payment.voidReason = voidReason;
  await payment.save();

  return payment;
}