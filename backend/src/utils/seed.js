import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Property from '../models/Property.js';
import Unit from '../models/Unit.js';
import Lease from '../models/Lease.js';
import Payment from '../models/Payment.js';
import MaintenanceRequest from '../models/MaintenanceRequest.js';
import Application from '../models/Application.js';

async function seed() {
  try {
    await connectDB();

    // Clear existing demo data
    await Promise.all([
      User.deleteMany({}),
      Property.deleteMany({}),
      Unit.deleteMany({}),
      Lease.deleteMany({}),
      Payment.deleteMany({}),
      MaintenanceRequest.deleteMany({}),
      Application.deleteMany({}),
    ]);

    // 1. Create demo users 
    const admin = await User.create({
      name: 'Andre Admin',
      email: 'admin@islandproperty.tt',
      phone: '868-728-5702',
      password: 'Password123',
      role: 'Administrator',
    });

    const manager = await User.create({
      name: 'Maria Manager',
      email: 'manager@islandproperty.tt',
      phone: '868-555-0101',
      password: 'Password123',
      role: 'Property Manager',
    });

    const tenant = await User.create({
      name: 'John Tenant',
      email: 'tenant@islandproperty.tt',
      phone: '868-412-1413',
      password: 'Password123!',
      role: 'Tenant',
    });

    // 2. Create properties
    const posProp = await Property.create({
      name: 'Maraval Palms Apartments',
      address: '14 Saddle Road, Maraval',
      region: 'Port of Spain',
      type: 'Apartment',
      description: 'Modern gated apartments close to shops and public transport.',
      managerId: manager._id,
    });

    const southProp = await Property.create({
      name: 'Gulf View Court',
      address: '22 Gulf View Drive, La Romaine',
      region: 'San Fernando',
      type: 'Townhouse',
      description: 'Quiet residential townhouses with parking.',
      managerId: manager._id,
    });

    // 3. Create units
    const unitA1 = await Unit.create({
      propertyId: posProp._id,
      unitNumber: 'A1',
      bedrooms: 2,
      bathrooms: 1,
      monthlyRent: 4500,
      status: 'Occupied',
    });

    await Unit.create([
      {
        propertyId: posProp._id,
        unitNumber: 'A2',
        bedrooms: 1,
        bathrooms: 1,
        monthlyRent: 3200,
        status: 'Vacant',
      },
      {
        propertyId: southProp._id,
        unitNumber: 'T1',
        bedrooms: 3,
        bathrooms: 2,
        monthlyRent: 6000,
        status: 'Vacant',
      },
    ]);

    //Create an active lease for Tenant
    const lease = await Lease.create({
      unitId: unitA1._id,
      tenantId: tenant._id,
      startDate: new Date('2026-06-01'),
      endDate: new Date('2027-05-31'),
      monthlyRent: 4500,
      securityDeposit: 4500,
      status: 'Active',
    });

    // Record one rent payment
    await Payment.create({
      leaseId: lease._id,
      tenantId: tenant._id,
      amount: 4500,
      period: '2026-12',
      method: 'Bank transfer',
      reference: 'TT-DEMO-001',
      recordedBy: manager._id,
    });

    // Create one sample maintenance request
    await MaintenanceRequest.create({
      unitId: unitA1._id,
      tenantId: tenant._id,
      title: 'Kitchen sink faucet dripping',
      description: 'The cold water tap in the kitchen drips steadily even when closed tightly.',
      category: 'Plumbing',
      priority: 'Medium',
      status: 'Open',
    });

    console.log('Seed completed successfully.');
    console.log('Demo logins (password for all: Password123):');
    console.log('  Admin:   admin@islandproperty.tt');
    console.log('  Manager: manager@islandproperty.tt');
    console.log('  Tenant:  tenant@islandproperty.tt');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  }
}

seed();