import Property from '../models/Property.js';
import Unit from '../models/Unit.js';
import User from '../models/User.js';
import Lease from '../models/Lease.js';
import Application from '../models/Application.js';
import Payment from '../models/Payment.js';
import MaintenanceRequest from '../models/MaintenanceRequest.js';

export async function getDashboardSummary(user) {
  if (user.role === 'Administrator') {
    const [totalUsers, totalProperties, totalUnits, vacantUnits, activeLeases, pendingApplications, openMaintenance, paymentAgg] =
      await Promise.all([
        User.countDocuments(),
        Property.countDocuments(),
        Unit.countDocuments(),
        Unit.countDocuments({ status: 'Vacant' }),
        Lease.countDocuments({ status: 'Active' }),
        Application.countDocuments({ status: 'Pending' }),
        MaintenanceRequest.countDocuments({ status: { $in: ['Open', 'In Progress'] } }),
        Payment.aggregate([
          { $match: { status: 'Completed' } },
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
      Application.countDocuments({ unitId: { $in: unitIds }, status: 'Pending' }),
      MaintenanceRequest.countDocuments({ unitId: { $in: unitIds }, status: { $in: ['Open', 'In Progress'] } }),
      Payment.aggregate([
        { $match: { leaseId: { $in: leaseIds }, status: 'Completed' } },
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

  // Tenant summary
  const [activeLeases, pendingApplications, openMaintenance] = await Promise.all([
    Lease.countDocuments({ tenantId: user._id, status: 'Active' }),
    Application.countDocuments({ tenantId: user._id, status: 'Pending' }),
    MaintenanceRequest.countDocuments({ tenantId: user._id, status: { $in: ['Open', 'In Progress'] } }),
  ]);

  return {
    activeLeases,
    pendingApplications,
    openMaintenance,
  };
}