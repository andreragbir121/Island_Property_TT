import Unit from '../models/Unit.js';
import Property from '../models/Property.js';

export async function listUnitsForUser(user) {
  const filter = {};
  if (user.role === 'Property Manager') {
    const props = await Property.find({ managerId: user._id }).select('_id');
    filter.propertyId = { $in: props.map((p) => p._id) };
  }
  return Unit.find(filter)
    .populate('propertyId', 'name region type')
    .sort({ createdAt: -1 });
}