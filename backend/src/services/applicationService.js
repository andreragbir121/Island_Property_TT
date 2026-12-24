import Application from '../models/Application.js';
import Unit from '../models/Unit.js';
import Property from '../models/Property.js';
import Lease from '../models/Lease.js';

function createError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export async function listApplicationsForUser(user) {
  const filter = {};
  if (user.role === 'Tenant') {
    filter.tenantId = user._id;
  } else if (user.role === 'Property Manager') {
    const props = await Property.find({ managerId: user._id }).select('_id');
    const units = await Unit.find({ propertyId: { $in: props.map((p) => p._id) } }).select('_id');
    filter.unitId = { $in: units.map((u) => u._id) };
  }

  return Application.find(filter)
    .populate('tenantId', 'name email phone')
    .populate({ path: 'unitId', populate: { path: 'propertyId', select: 'name address region type' } })
    .sort({ createdAt: -1 });
}

export async function createApplication(tenantId, payload) {
  const unit = await Unit.findById(payload.unitId);
  if (!unit) throw createError('Unit not found', 404);
  if (unit.status !== 'Vacant') throw createError('Only vacant units can receive applications', 409);

  const duplicate = await Application.findOne({
    tenantId,
    unitId: payload.unitId,
    status: { $in: ['Submitted', 'Under review', 'Approved'] },
  });
  if (duplicate) throw createError('You already have an active application for this unit', 409);

  return Application.create({
    unitId: payload.unitId,
    message: payload.message || '',
    tenantId,
  });
}

export async function updateApplicationStatus(applicationId, { status }, reviewerId) {
  const application = await Application.findById(applicationId);
  if (!application) throw createError('Application not found', 404);

  if (status === 'Approved') {
    const unit = await Unit.findById(application.unitId);
    if (!unit) throw createError('Unit not found', 404);

    const existingLease = await Lease.findOne({
      unitId: application.unitId,
      status: 'Active',
    });

    if (existingLease || unit.status !== 'Vacant') {
      throw createError(
        'Cannot approve application: this unit already has an active lease or is occupied.',
        409
      );
    }

    const startDate = new Date();
    const endDate = new Date();
    endDate.setFullYear(endDate.getFullYear() + 1);

    await Lease.create({
      unitId: application.unitId,
      tenantId: application.tenantId,
      startDate,
      endDate,
      monthlyRent: unit.monthlyRent ?? unit.rent,
      status: 'Active',
    });

    unit.status = 'Occupied';
    await unit.save();
  }

  application.status = status;
  if (reviewerId) {
    application.reviewedBy = reviewerId;
    application.reviewedAt = new Date();
  }
  await application.save();

  return application;
}