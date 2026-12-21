import * as leaseService from '../services/leaseService.js';

export async function getLeases(req, res, next) {
  try {
    const leases = await leaseService.listLeasesForUser(req.user);
    res.json({ success: true, data: leases });
  } catch (err) {
    next(err);
  }
}

export async function createLease(req, res, next) {
  try {
    const lease = await leaseService.createLease(req.body);
    res.status(201).json({ success: true, data: lease });
  } catch (err) {
    next(err);
  }
}

export async function setLeaseStatus(req, res, next) {
  try {
    const lease = await leaseService.updateLeaseStatus(req.params.id, req.body.status);
    res.json({ success: true, data: lease });
  } catch (err) {
    next(err);
  }
}