import * as applicationService from '../services/applicationService.js';

export async function getApplications(req, res, next) {
  try {
    const applications = await applicationService.listApplicationsForUser(req.user);
    res.json({ success: true, data: applications });
  } catch (err) {
    next(err);
  }
}

export async function createApplication(req, res, next) {
  try {
    const application = await applicationService.createApplication(req.user._id, req.body);
    res.status(201).json({ success: true, data: application });
  } catch (err) {
    next(err);
  }
}

export async function setApplicationStatus(req, res, next) {
  try {
    const application = await applicationService.updateApplicationStatus(req.params.id, req.body);
    res.json({ success: true, data: application });
  } catch (err) {
    next(err);
  }
}