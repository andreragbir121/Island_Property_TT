import Property from '../models/Property.js';
import Unit from '../models/Unit.js';
import Lease from '../models/Lease.js';

function createError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export async function listPropertiesForUser(user) {
  const filter = user.role === 'Property Manager' ? { managerId: user._id } : {};
  return Property.find(filter).sort({ createdAt: -1 });
}

export async function createProperty(payload, managerId) {
  const { bedrooms, bathrooms, monthlyRent, ...propertyData } = payload;
  const property = await Property.create({ ...propertyData, managerId });

  if (property.type === 'House' && Number(monthlyRent) > 0) {
    await Unit.create({
      propertyId: property._id,
      unitNumber: 'House',
      bedrooms: Number(bedrooms ?? 1),
      bathrooms: Number(bathrooms ?? 1),
      monthlyRent: Number(monthlyRent),
      status: 'Vacant',
    });
  }

  return property;
}

export async function deleteProperty(propertyId) {
  const units = await Unit.find({ propertyId }).select('_id');
  const unitIds = units.map((u) => u._id);

  const activeLease = await Lease.findOne({ unitId: { $in: unitIds }, status: 'Active' });
  if (activeLease) {
    throw createError('Cannot delete a property with active leases', 409);
  }

  await Unit.deleteMany({ propertyId });
  const deleted = await Property.findByIdAndDelete(propertyId);
  if (!deleted) throw createError('Property not found', 404);
}

export async function addUnitToProperty(propertyId, payload) {
  try {
    return await Unit.create({ ...payload, propertyId });
  } catch (err) {
    if (err.code === 11000) {
      throw createError('Unit number already exists for this property', 409);
    }
    throw err;
  }
}

export async function deleteUnitFromProperty(propertyId, unitId) {
  const activeLease = await Lease.findOne({ unitId, status: 'Active' });
  if (activeLease) {
    throw createError('Cannot delete a unit with an active lease', 409);
  }
  const deleted = await Unit.findOneAndDelete({ _id: unitId, propertyId });
  if (!deleted) throw createError('Unit not found', 404);
}