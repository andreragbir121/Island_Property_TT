import { getDashboardSummary } from '../services/dashboardService.js';

export async function getSummary(req, res, next) {
  try {
    const data = await getDashboardSummary(req.user);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}