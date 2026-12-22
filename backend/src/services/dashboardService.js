import Property from '../models/Property.js';
import Unit from '../models/Unit.js';
import User from '../models/User.js';
import Lease from '../models/Lease.js';
import Application from '../models/Application.js';
import Payment from '../models/Payment.js';
import MaintenanceRequest from '../models/MaintenanceRequest.js';

export async function getDashboardSummary(user) {
  if (user.role === 'Administrator') {
    const [ totalUsers, totalProperties, totalUnits, vacantUnits, activeLeases, pendingApplications, openMaintenance,paymentAgg,] = 
    await Promise.all([
      User.countDocuments(),
      Property.countDocuments(),
      Unit.countDocuments(),
      Unit.countDocuments({ status: 'Vacant' }),
      Lease.countDocuments({ status: 'Active' }),
      Application.countDocuments({ status: { $in: ['Submitted', 'Under review'] } }),
      MaintenanceRequest.countDocuments({ status: { $in: ['Open', 'In Progress'] } }),
      Payment.aggregate([
        { $match: { isVoided: false } },
        { $group: { _id: null, totalCollected: { $sum: '$amount' } } },
      ]),
    ]);

    return {
      totalUsers,
      totalProperties,
      totalUnits,
      vacantUnits,
      activeLeases,
      pendingApplications,
      openMaintenance,
      totalCollected: paymentAgg[0]?.totalCollected || 0,
    };
  }

  if (user.role === 'Property Manager') {
    const props = await Property.find({ managerId: user._id }).select('_id');
    const propIds = props.map((p) => p._id);
    const units = await Unit.find({ propertyId: { $in: propIds } }).select('_id status');
    const unitIds = units.map((u) => u._id);
    const leases = await Lease.find({ unitId: { $in: unitIds } }).select('_id status');
    const leaseIds = leases.map((l) => l._id);

    const [pendingApplications, openMaintenance, paymentAgg] = await Promise.all([
      Application.countDocuments({
        unitId: { $in: unitIds },
        status: { $in: ['Submitted', 'Under review'] },
      }),
      MaintenanceRequest.countDocuments({
        unitId: { $in: unitIds },
        status: { $in: ['Open', 'In Progress'] },
      }),
      Payment.aggregate([
        { $match: { leaseId: { $in: leaseIds }, isVoided: false } },
        { $group: { _id: null, totalCollected: { $sum: '$amount' } } },
      ]),
    ]);

    return {
      totalProperties: props.length,
      totalUnits: units.length,
      vacantUnits: units.filter((u) => u.status === 'Vacant').length,
      activeLeases: leases.filter((l) => l.status === 'Active').length,
      pendingApplications,
      openMaintenance,
      totalCollected: paymentAgg[0]?.totalCollected || 0,
    };
  }

  // Tenant dashboard
  const [applications, activeLease, maintenanceRequests] = await Promise.all([
    Application.find({ tenantId: user._id })
      .populate({
        path: 'unitId',
        populate: { path: 'propertyId', select: 'name address region type' },
      })
      .sort({ createdAt: -1 }),
    Lease.findOne({ tenantId: user._id, status: 'Active' })
      .populate({
        path: 'unitId',
        populate: { path: 'propertyId', select: 'name address region type' },
      }),
    MaintenanceRequest.find({ tenantId: user._id }).sort({ createdAt: -1 }),
  ]);

  const payments = activeLease
    ? await Payment.find({ leaseId: activeLease._id }).sort({ paymentDate: -1 })
    : [];

  return {
    activeLease,
    activeLeases: activeLease ? 1 : 0,
    applications,
    pendingApplications: applications.filter((a) =>
      ['Submitted', 'Under review'].includes(a.status)
    ).length,
    payments,
    maintenanceRequests,
    openMaintenance: maintenanceRequests.filter((m) =>
      ['Open', 'In Progress'].includes(m.status)
    ).length,
  };
}