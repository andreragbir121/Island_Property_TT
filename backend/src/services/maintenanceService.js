import MaintenanceRequest from '../models/MaintenanceRequest.js';
import Unit from '../models/Unit.js';
import Property from '../models/Property.js';

function createError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export async function listRequestsForUser(user) {
  const filter = {};
  if (user.role === 'Tenant') {
    filter.tenantId = user._id;
  } else if (user.role === 'Property Manager') {
    const props = await Property.find({ managerId: user._id }).select('_id');
    const units = await Unit.find({ propertyId: { $in: props.map((p) => p._id) } }).select('_id');
    filter.unitId = { $in: units.map((u) => u._id) };
  }

  return MaintenanceRequest.find(filter)
    .populate('tenantId', 'name email phone')
    .populate({ path: 'unitId', populate: { path: 'propertyId', select: 'name address region' } })
    .sort({ createdAt: -1 });
}

export async function createRequest(tenantId, payload) {
  const unit = await Unit.findById(payload.unitId);
  if (!unit) throw createError('Unit not found', 404);

  return MaintenanceRequest.create({
    ...payload,
    tenantId,
    status: 'Open',
  });
}

export async function updateRequestStatus(requestId, { status, notes }) {
  const request = await MaintenanceRequest.findById(requestId);
  if (!request) throw createError('Maintenance request not found', 404);

  request.status = status;
  if (notes !== undefined) request.notes = notes;
  await request.save();

  return request;
}