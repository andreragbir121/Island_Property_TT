import { listUnitsForUser } from '../services/unitService.js';

export async function getUnits(req, res, next) {
  try {
    const units = await listUnitsForUser(req.user);
    res.json({ success: true, data: units });
  } catch (err) {
    next(err);
  }
}