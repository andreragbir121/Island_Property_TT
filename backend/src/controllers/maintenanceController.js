import * as maintenanceService from '../services/maintenanceService.js';

export async function getRequests(req, res, next) {
  try {
    const requests = await maintenanceService.listRequestsForUser(req.user);
    res.json({ success: true, data: requests });
  } catch (err) {
    next(err);
  }
}

export async function createRequest(req, res, next) {
  try {
    const request = await maintenanceService.createRequest(req.user._id, req.body);
    res.status(201).json({ success: true, data: request });
  } catch (err) {
    next(err);
  }
}

export async function setRequestStatus(req, res, next) {
  try {
    const request = await maintenanceService.updateRequestStatus(req.params.id, req.body);
    res.json({ success: true, data: request });
  } catch (err) {
    next(err);
  }
}