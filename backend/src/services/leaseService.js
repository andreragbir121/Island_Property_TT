import Lease from '../models/Lease.js';
import Unit from '../models/Unit.js';
import Property from '../models/Property.js';

function createError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export async function listLeasesForUser(user) {
  const filter = {};
  if (user.role === 'Tenant') {
    filter.tenantId = user._id;
  } else if (user.role === 'Property Manager') {
    const props = await Property.find({ managerId: user._id }).select('_id');
    const units = await Unit.find({ propertyId: { $in: props.map((p) => p._id) } }).select('_id');
    filter.unitId = { $in: units.map((u) => u._id) };
  }

  return Lease.find(filter)
    .populate('tenantId', 'name email phone')
    .populate({ path: 'unitId', populate: { path: 'propertyId', select: 'name address region type' } })
    .sort({ createdAt: -1 });
}

export async function createLease(payload) {
  const start = new Date(payload.startDate);
  const end = new Date(payload.endDate);
  if (end <= start) throw createError('End date must be after start date', 400);

  const unit = await Unit.findById(payload.unitId);
  if (!unit) throw createError('Unit not found', 404);

  const overlapping = await Lease.findOne({
    unitId: payload.unitId,
    status: 'Active',
    startDate: { $lte: end },
    endDate: { $gte: start },
  });
  if (overlapping) {
    throw createError('This unit already has an active lease overlapping those dates', 409);
  }

  const lease = await Lease.create({ ...payload, startDate: start, endDate: end, status: 'Active' });
  await Unit.findByIdAndUpdate(payload.unitId, { status: 'Occupied' });
  return lease;
}

export async function updateLeaseStatus(leaseId, status) {
  const lease = await Lease.findById(leaseId);
  if (!lease) throw createError('Lease not found', 404);

  lease.status = status;
  await lease.save();

  if (status === 'Terminated' || status === 'Expired') {
    await Unit.findByIdAndUpdate(lease.unitId, { status: 'Vacant' });
  }

  return lease;
}