import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Property from '../src/models/Property.js';
import Unit from '../src/models/Unit.js';
import Lease from '../src/models/Lease.js';
import Payment from '../src/models/Payment.js';
import 'dotenv/config';

let tenantToken;
let managerToken;
let tenantUser;
let managerUser;
let testProperty;
let testUnit;

beforeAll(async () => {
  const uri = process.env.MONGO_URI_TEST || process.env.MONGO_URI;
  await mongoose.connect(uri);

  // Clean test records created with @test-island.tt emails
  const oldUsers = await User.find({ email: /@test-island\.tt$/ });
  const oldUserIds = oldUsers.map((u) => u._id);
  const oldProps = await Property.find({ managerId: { $in: oldUserIds } });
  const oldPropIds = oldProps.map((p) => p._id);
  const oldUnits = await Unit.find({ propertyId: { $in: oldPropIds } });
  const oldUnitIds = oldUnits.map((u) => u._id);
  const oldLeases = await Lease.find({ unitId: { $in: oldUnitIds } });
  const oldLeaseIds = oldLeases.map((l) => l._id);

  await Payment.deleteMany({ leaseId: { $in: oldLeaseIds } });
  await Lease.deleteMany({ _id: { $in: oldLeaseIds } });
  await Unit.deleteMany({ _id: { $in: oldUnitIds } });
  await Property.deleteMany({ _id: { $in: oldPropIds } });
  await User.deleteMany({ _id: { $in: oldUserIds } });

  // Create a test Tenant via register endpoint
  const tenantRes = await request(app).post('/api/v1/auth/register').send({
    name: 'Test Tenant',
    email: 'tenant@test-island.tt',
    phone: '868-555-0101',
    password: 'Password123',
  });
  tenantToken = tenantRes.body.data.token;
  tenantUser = tenantRes.body.data.user;

  // Create a test Property Manager directly
  managerUser = await User.create({
    name: 'Test Manager',
    email: 'manager@test-island.tt',
    phone: '868-555-0102',
    password: 'Password123',
    role: 'Property Manager',
  });
  const managerLogin = await request(app).post('/api/v1/auth/login').send({
    email: 'manager@test-island.tt',
    password: 'Password123',
  });
  managerToken = managerLogin.body.data.token;

  // Create a test Property & Vacant Unit
  testProperty = await Property.create({
    name: 'Test Palms',
    address: '10 Test Road',
    region: 'Port of Spain',
    type: 'Apartment',
    managerId: managerUser._id,
  });

  testUnit = await Unit.create({
    propertyId: testProperty._id,
    unitNumber: 'T-101',
    bedrooms: 2,
    bathrooms: 1,
    monthlyRent: 4500,
    status: 'Vacant',
  });
});

afterAll(async () => {
  await Payment.deleteMany({ leaseId: { $in: await Lease.find({ unitId: testUnit._id }).distinct('_id') } });
  await Lease.deleteMany({ unitId: testUnit._id });
  await Unit.deleteMany({ _id: testUnit._id });
  await Property.deleteMany({ _id: testProperty._id });
  await User.deleteMany({ email: /@test-island\.tt$/ });
  await mongoose.connection.close();
});

describe('Public & Health Endpoints', () => {
  test('GET /api/v1/health returns 200', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('GET /api/v1/listings returns vacant units publicly', async () => {
    const res = await request(app).get('/api/v1/listings');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.items)).toBe(true);
  });
});

describe('Auth & RBAC', () => {
  test('POST /api/v1/auth/register rejects duplicate email', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Duplicate Tenant',
      email: 'tenant@test-island.tt',
      phone: '868-555-0199',
      password: 'Password123',
    });
    expect(res.statusCode).toBe(409);
  });

  test('GET /api/v1/auth/me returns authenticated user', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${tenantToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.email).toBe('tenant@test-island.tt');
  });

  test('Tenant cannot access admin user list', async () => {
    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${tenantToken}`);
    expect(res.statusCode).toBe(403);
  });
});

describe('Leases & Payments', () => {
  let leaseId;
  let paymentId;

  test('Manager can create an active lease', async () => {
    const res = await request(app)
      .post('/api/v1/leases')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        unitId: testUnit._id,
        tenantId: tenantUser._id,
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        monthlyRent: 4500,
      });
    expect(res.statusCode).toBe(201);
    leaseId = res.body.data._id;
  });

  test('Rejects overlapping active lease on same unit', async () => {
    const res = await request(app)
      .post('/api/v1/leases')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        unitId: testUnit._id,
        tenantId: tenantUser._id,
        startDate: '2026-06-01',
        endDate: '2027-05-31',
        monthlyRent: 4500,
      });
    expect(res.statusCode).toBe(409);
  });

  test('Manager can record and void a payment once', async () => {
    const createRes = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({
        leaseId,
        amount: 4500,
        period: '2026-01',
        method: 'Cash',
      });
    expect(createRes.statusCode).toBe(201);

    console.log('PAYMENT ERROR:', createRes.body);

    expect(createRes.statusCode).toBe(201);
    paymentId = createRes.body.data._id;

    const voidRes = await request(app)
      .patch(`/api/v1/payments/${paymentId}/void`)
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ voidReason: 'Entered in error' });
      expect(voidRes.statusCode).toBe(200);
     expect(voidRes.body.data.isVoided).toBe(true);

    const doubleVoidRes = await request(app)
      .patch(`/api/v1/payments/${paymentId}/void`)
      .set('Authorization', `Bearer ${managerToken}`);
    expect(doubleVoidRes.statusCode).toBe(409);
  });
});