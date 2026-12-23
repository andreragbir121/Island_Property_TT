import Property from '../models/Property.js';
import Unit from '../models/Unit.js';
import User from '../models/User.js';
import Lease from '../models/Lease.js';
import Application from '../models/Application.js';
import Payment from '../models/Payment.js';
import MaintenanceRequest from '../models/MaintenanceRequest.js';

function calculateLeaseBalance(lease, payments = []) {
  const now = new Date();
  const start = new Date(lease.startDate || now);

  // Count billing months from lease startDate through the current month (inclusive)
  const monthsElapsed = Math.max(
    1,
    (now.getFullYear() - start.getFullYear()) * 12 +
      (now.getMonth() - start.getMonth()) +
      1
  );

  const monthly = Number(lease.monthlyRent || 0);
  const totalExpected = monthsElapsed * monthly;
  const totalPaid = payments
    .filter((p) => !p.isVoided)
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const outstandingBalance = Math.max(0, totalExpected - totalPaid);

  const nextDueDate =
    outstandingBalance > 0
      ? new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
      : new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString();

  return { outstandingBalance, nextDueDate, totalPaid, monthsElapsed };
}
export async function getDashboardSummary(user) {
 if (user.role === 'Administrator') {
    const currentPeriod = new Date().toISOString().slice(0, 7); 
    const now = new Date();
    const in60Days = new Date();
    in60Days.setDate(in60Days.getDate() + 60);

    const [
      totalUsers,
      totalProperties,
      units,
      leases,
      pendingApplications,
      openMaintenance,
      allPaymentsAgg,
      monthPayments,
    ] = await Promise.all([
      User.countDocuments(),
      Property.countDocuments(),
      Unit.find().select('_id status'),
      Lease.find({ status: 'Active' }).select('_id monthlyRent endDate'),
      Application.countDocuments({ status: { $in: ['Submitted', 'Under review'] } }),
      MaintenanceRequest.countDocuments({ status: { $in: ['Open', 'Assigned', 'In progress'] } }),
      Payment.aggregate([
        { $match: { isVoided: false } },
        { $group: { _id: null, totalCollected: { $sum: '$amount' } } },
      ]),
      Payment.find({ period: currentPeriod, isVoided: false }).select('leaseId amount'),
    ]);

    const totalUnits = units.length;
    const vacantUnits = units.filter((u) => u.status === 'Vacant').length;
    const occupiedUnits = units.filter((u) => u.status === 'Occupied').length;
    const occupancyRate = totalUnits
      ? Math.round((occupiedUnits / totalUnits) * 100)
      : 0;

    // Group current month payments by leaseId
    const paidByLease = {};
    let rentCollected = 0;
    for (const p of monthPayments) {
      const id = p.leaseId.toString();
      paidByLease[id] = (paidByLease[id] || 0) + Number(p.amount || 0);
      rentCollected += Number(p.amount || 0);
    }

    let rentDue = 0;
    let overdueLeases = 0;
    let endingIn60Days = 0;

    for (const l of leases) {
      const monthly = Number(l.monthlyRent || 0);
      const paid = paidByLease[l._id.toString()] || 0;
      rentDue += monthly;
      if (monthly - paid > 0) overdueLeases++;
      if (l.endDate && l.endDate >= now && l.endDate <= in60Days) {
        endingIn60Days++;
      }
    }

    return {
      totalUsers,
      totalProperties,
      totalUnits,
      vacantUnits,
      activeLeases: leases.length,
      occupancyRate,
      pendingApplications,
      openMaintenance,
      rentCollected,
      rentDue,
      overdueLeases,
      endingIn60Days,
      totalCollected: allPaymentsAgg[0]?.totalCollected || 0,
    };
  }

if (user.role === 'Property Manager') {
    const props = await Property.find({ managerId: user._id }).select('_id');
    const propIds = props.map((p) => p._id);
    const units = await Unit.find({ propertyId: { $in: propIds } }).select('_id status');
    const unitIds = units.map((u) => u._id);

    const leases = await Lease.find({ unitId: { $in: unitIds } })
      .populate('tenantId', 'name email')
      .populate('unitId', 'unitNumber')
      .select('_id status monthlyRent tenantId unitId');
    const leaseIds = leases.map((l) => l._id);

    const currentPeriod = new Date().toISOString().slice(0, 7); // e.g., '2026-12'

    const [pendingApplications, openMaintenance, allPaymentsAgg, monthPayments] = await Promise.all([
      Application.countDocuments({
        unitId: { $in: unitIds },
        status: { $in: ['Submitted', 'Under review'] },
      }),
      MaintenanceRequest.countDocuments({
        unitId: { $in: unitIds },
        status: { $in: ['Open', 'In progress'] },
      }),
      Payment.aggregate([
        { $match: { leaseId: { $in: leaseIds }, isVoided: false } },
        { $group: { _id: null, totalCollected: { $sum: '$amount' } } },
      ]),
      Payment.find({
        leaseId: { $in: leaseIds },
        period: currentPeriod,
        isVoided: false,
      }).select('leaseId amount'),
    ]);

    const activeLeasesList = leases.filter((l) => l.status === 'Active');
    const occupiedUnits = units.filter((u) => u.status === 'Occupied').length;
    const occupancyRate = units.length
      ? Math.round((occupiedUnits / units.length) * 100)
      : 0;

    // Group current month payments by leaseId
    const paidByLease = {};
    let rentCollected = 0;
    for (const p of monthPayments) {
      const id = p.leaseId.toString();
      paidByLease[id] = (paidByLease[id] || 0) + Number(p.amount || 0);
      rentCollected += Number(p.amount || 0);
    }

    // Calculate rent due and overdue tenants for current month
    let rentDue = 0;
    const overdueTenants = [];
    for (const l of activeLeasesList) {
      const monthly = Number(l.monthlyRent || 0);
      const paid = paidByLease[l._id.toString()] || 0;
      const balance = Math.max(0, monthly - paid);
      rentDue += monthly;
      if (balance > 0) {
        overdueTenants.push({
          tenantName: l.tenantId?.name || 'Tenant',
          unitNumber: l.unitId?.unitNumber || '',
          period: currentPeriod,
          balance,
        });
      }
    }

    return {
      totalProperties: props.length,
      totalUnits: units.length,
      vacantUnits: units.filter((u) => u.status === 'Vacant').length,
      activeLeases: activeLeasesList.length,
      occupancyRate,
      pendingApplications,
      openMaintenance,
      rentCollected,
      rentDue,
      overdueLeases: overdueTenants.length,
      overdueTenants,
      totalCollected: allPaymentsAgg[0]?.totalCollected || 0,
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

  let outstandingBalance = 0;
  let nextDueDate = null;

  if (activeLease) {
    const now = new Date();
    const start = new Date(activeLease.startDate);
    const monthly = Number(activeLease.monthlyRent || 0);

    // Count billing months from lease startDate through current month
    const monthsElapsed = Math.max(
      1,
      (now.getFullYear() - start.getFullYear()) * 12 +
        (now.getMonth() - start.getMonth()) +
        1
    );

    const totalExpected = monthsElapsed * monthly;
    const totalPaid = payments
      .filter((p) => !p.isVoided)
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    outstandingBalance = Math.max(0, totalExpected - totalPaid);

    // If they owe money, rent is due now
    nextDueDate =
      outstandingBalance > 0
        ? new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
        : new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString();
  }

  return {
    activeLease,
    activeLeases: activeLease ? 1 : 0,
    applications,
    pendingApplications: applications.filter((a) =>
      ['Submitted', 'Under review'].includes(a.status)
    ).length,
    payments,
    outstandingBalance,
    nextDueDate,
    maintenanceRequests,
    openMaintenance: maintenanceRequests.filter((m) =>
      ['Open', 'Assigned', 'In progress'].includes(m.status)
    ).length,
  };

}