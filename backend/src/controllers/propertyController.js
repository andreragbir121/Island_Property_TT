import * as propertyService from '../services/propertyService.js';

export async function getProperties(req, res, next) {
  try {
    const properties = await propertyService.listPropertiesForUser(req.user);
    res.json({ success: true, data: properties });
  } catch (err) {
    next(err);
  }
}

export async function createProperty(req, res, next) {
  try {
    const property = await propertyService.createProperty(req.body, req.user._id);
    res.status(201).json({ success: true, data: property });
  } catch (err) {
    next(err);
  }
}

export async function deleteProperty(req, res, next) {
  try {
    await propertyService.deleteProperty(req.params.id);
    res.json({ success: true, message: 'Property deleted' });
  } catch (err) {
    next(err);
  }
}

export async function addUnit(req, res, next) {
  try {
    const unit = await propertyService.addUnitToProperty(req.params.id, req.body);
    res.status(201).json({ success: true, data: unit });
  } catch (err) {
    next(err);
  }
}

export async function deleteUnit(req, res, next) {
  try {
    await propertyService.deleteUnitFromProperty(req.params.propertyId, req.params.unitId);
    res.json({ success: true, message: 'Unit deleted' });
  } catch (err) {
    next(err);
  }
}