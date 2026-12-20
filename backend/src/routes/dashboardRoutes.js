import { Router } from 'express';
import Property from '../models/Property.js';
import Unit from '../models/Unit.js';
import Lease from '../models/Lease.js';
import Payment from '../models/Payment.js';
import MaintenanceRequest from '../models/MaintenanceRequest.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();
router.use(protect);

function currentPeriod() {
  return new Date().toISOString().slice(0, 7); // YYYY-MM
}

// GET /api/v1/dashboard/tenant
router.get('/tenant', authorize('Tenant'), async (req, res, next) => {
  try {
    const activeLease = await Lease.findOne({ tenantId: req.user._id, status: 'Active' })
      .populate({ path: 'unitId', populate: { path: 'propertyId', select: 'name address region' } });

    const [payments, maintenanceRequests] = await Promise.all([
      Payment.find({ tenantId: req.user._id }).sort({ paymentDate: -1 }),
      MaintenanceRequest.find({ tenantId: req.user._id }).sort({ createdAt: -1 }),
    ]);

    const period = currentPeriod();
    let outstandingBalance = 0;
    let nextDueDate = null;

    if (activeLease) {
      const paidThisMonth = payments
        .filter((p) => !p.isVoided && p.period === period && String(p.leaseId) === String(activeLease._id))
        .reduce((sum, p) => sum + p.amount, 0);

      outstandingBalance = Math.max(0, activeLease.monthlyRent - paidThisMonth);

      const now = new Date();
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      nextDueDate = nextMonth.toISOString().slice(0, 10);
    }

    res.json({
      success: true,
      data: {
        activeLease,
        nextDueDate,
        outstandingBalance,
        payments,
        maintenanceRequests,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Helper for manager & admin stats
async function computePortfolioStats(propertyFilter = {}) {
  const properties = await Property.find(propertyFilter).select('_id');
  const propIds = properties.map((p) => p._id);

  const units = await Unit.find({ propertyId: { $in: propIds } });
  const unitIds = units.map((u) => u._id);

  const occupiedCount = units.filter((u) => u.status === 'Occupied').length;
  const occupancyRate = units.length ? Math.round((occupiedCount / units.length) * 100) : 0;

  const activeLeases = await Lease.find({ unitId: { $in: unitIds }, status: 'Active' })
    .populate('tenantId', 'name')
    .populate('unitId', 'unitNumber');

  const leaseIds = activeLeases.map((l) => l._id);
  const period = currentPeriod();

  const monthPayments = await Payment.find({
    leaseId: { $in: leaseIds },
    period,
    isVoided: false,
  });

  const rentCollected = monthPayments.reduce((sum, p) => sum + p.amount, 0);
  const rentDue = activeLeases.reduce((sum, l) => sum + l.monthlyRent, 0);

  const overdueTenants = [];
  for (const lease of activeLeases) {
    const paid = monthPayments
      .filter((p) => String(p.leaseId) === String(lease._id))
      .reduce((sum, p) => sum + p.amount, 0);
    if (paid < lease.monthlyRent) {
      overdueTenants.push({
        tenantName: lease.tenantId?.name || 'Tenant',
        unitNumber: lease.unitId?.unitNumber || '',
        period,
        balance: lease.monthlyRent - paid,
      });
    }
  }

  const in60Days = new Date();
  in60Days.setDate(in60Days.getDate() + 60);
  const expiringLeases60Days = activeLeases.filter((l) => l.endDate <= in60Days).length;

  return {
    totalProperties: properties.length,
    totalUnits: units.length,
    occupancyRate,
    rentCollected,
    rentDue,
    overdueLeases: overdueTenants.length,
    overdueTenants,
    expiringLeases60Days,
  };
}

// GET /api/v1/dashboard/manager
router.get('/manager', authorize('Property Manager', 'Administrator'), async (req, res, next) => {
  try {
    const stats = await computePortfolioStats({ managerId: req.user._id });
    res.json({ success: true, data: stats });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/dashboard/admin
router.get('/admin', authorize('Administrator'), async (req, res, next) => {
  try {
    const stats = await computePortfolioStats({});
    res.json({ success: true, data: stats });
  } catch (err) {
    next(err);
  }
});

export default router;