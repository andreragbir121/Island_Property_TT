import { Router } from 'express';
import Unit from '../models/Unit.js';
import Property from '../models/Property.js';

const router = Router();

// GET /api/v1/listings (public vacant unit search, filters, sorting)
router.get('/', async (req, res, next) => {
  try {
    const {
      search = '',
      region = '',
      type = '',
      minBedrooms,
      minRent,
      maxRent,
      sortBy = 'monthlyRent',
      sortOrder = 'asc',
      page = 1,
      limit = 9,
    } = req.query;

    // Filter matching properties first if search/region/type provided
    const propFilter = {};
    if (region) propFilter.region = region;
    if (type) propFilter.type = type;
    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      propFilter.$or = [{ name: regex }, { address: regex }];
    }

    const matchingProps = await Property.find(propFilter).select('_id');
    const propIds = matchingProps.map((p) => p._id);

    const unitFilter = {
      status: 'Vacant',
      propertyId: { $in: propIds },
    };

    if (minBedrooms !== undefined && minBedrooms !== '') {
      unitFilter.bedrooms = { $gte: Number(minBedrooms) };
    }
    if (minRent || maxRent) {
      unitFilter.monthlyRent = {};
      if (minRent) unitFilter.monthlyRent.$gte = Number(minRent);
      if (maxRent) unitFilter.monthlyRent.$lte = Number(maxRent);
    }

    const allowedSortFields = ['monthlyRent', 'createdAt', 'bedrooms'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'monthlyRent';
    const safeSortOrder = sortOrder === 'desc' ? -1 : 1;

    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 9));
    const skip = (safePage - 1) * safeLimit;

    const [items, total] = await Promise.all([
      Unit.find(unitFilter)
        .populate('propertyId', 'name address region type')
        .sort({ [safeSortBy]: safeSortOrder })
        .skip(skip)
        .limit(safeLimit),
      Unit.countDocuments(unitFilter),
    ]);

    res.json({
      success: true,
      data: { items, total, page: safePage, limit: safeLimit },
    });
  } catch (err) {
    next(err);
  }
});

export default router;