import { searchVacantListings } from '../services/listingService.js';

export async function getListings(req, res, next) {
  try {
    const data = await searchVacantListings(req.query);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}