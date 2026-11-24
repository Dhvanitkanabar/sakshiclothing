import request from 'supertest';
import mongoose from '../../backend/node_modules/mongoose/index.js';
import jwt from '../../backend/node_modules/jsonwebtoken/index.js';
import app from '../../backend/src/app.js';
import User from '../../backend/src/models/User.model.js';
import Order from '../../backend/src/models/Order.model.js';
import Address from '../../backend/src/models/Address.model.js';

describe('Security Audit v2: Comprehensive Authorization Matrix & Boundary Tests', () => {
  let customerA;
  let customerB;
  let adminUser;
  let superadminUser;

  let tokenCustomerA;
  let tokenCustomerB;
  let tokenAdmin;
  let tokenSuperadmin;

  let orderCustomerB;
  let addressCustomerB;

  const JWT_SECRET = process.env.JWT_SECRET || 'secret-access';

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      const mongoUri = process.env.MONGODB_URI_TEST || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/sakshiclothing';
      await mongoose.connect(mongoUri);
    }

    // Clean up test fixtures if present
    await User.deleteMany({ email: { $in: ['sec_cust_a@test.com', 'sec_cust_b@test.com', 'sec_admin@test.com', 'sec_superadmin@test.com'] } });

    // Seed test personas with unique clerkUserId
    customerA = await User.create({
      fullName: 'Customer Alice',
      email: 'sec_cust_a@test.com',
      clerkUserId: 'clerk_test_alice_001',
      role: 'user',
      isActive: true,
      isBlocked: false
    });

    customerB = await User.create({
      fullName: 'Customer Bob',
      email: 'sec_cust_b@test.com',
      clerkUserId: 'clerk_test_bob_002',
      role: 'user',
      isActive: true,
      isBlocked: false
    });

    adminUser = await User.create({
      fullName: 'Staff Admin',
      email: 'sec_admin@test.com',
      clerkUserId: 'clerk_test_admin_003',
      role: 'admin',
      isActive: true,
      isBlocked: false
    });

    superadminUser = await User.create({
      fullName: 'Super Admin',
      email: 'sec_superadmin@test.com',
      clerkUserId: 'clerk_test_superadmin_004',
      role: 'superadmin',
      isActive: true,
      isBlocked: false
    });

    // Create tokens
    tokenCustomerA = jwt.sign({ id: customerA._id }, JWT_SECRET, { expiresIn: '1h' });
    tokenCustomerB = jwt.sign({ id: customerB._id }, JWT_SECRET, { expiresIn: '1h' });
    tokenAdmin = jwt.sign({ id: adminUser._id }, JWT_SECRET, { expiresIn: '1h' });
    tokenSuperadmin = jwt.sign({ id: superadminUser._id }, JWT_SECRET, { expiresIn: '1h' });

    // Seed resources owned by Customer B
    addressCustomerB = await Address.create({
      user: customerB._id,
      fullName: 'Bob Receiver',
      phone: '+919876543210',
      houseNumber: 'Flat 402',
      street: 'Ring Road',
      area: 'Athwa Lines',
      city: 'Surat',
      state: 'Gujarat',
      country: 'India',
      pincode: '395007',
      isDefault: true
    });

    orderCustomerB = await Order.create({
      orderNumber: 'SC-SEC-B001',
      customer: customerB._id,
      products: [],
      totals: { grandTotal: 999, itemsTotal: 999, shippingCharges: 0, discount: 0 },
      shippingAddress: {
        fullName: 'Bob Receiver',
        phone: '+919876543210',
        houseNumber: 'Flat 402',
        street: 'Ring Road',
        city: 'Surat',
        state: 'Gujarat',
        country: 'India',
        pincode: '395007'
      },
      orderStatus: 'pending_approval',
      paymentStatus: 'completed'
    });
  });

  afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
      await User.deleteMany({ email: { $in: ['sec_cust_a@test.com', 'sec_cust_b@test.com', 'sec_admin@test.com', 'sec_superadmin@test.com'] } });
      if (addressCustomerB) await Address.findByIdAndDelete(addressCustomerB._id);
      if (orderCustomerB) await Order.findByIdAndDelete(orderCustomerB._id);
      await mongoose.disconnect();
    }
  });

  describe('1. IDOR Protection: Cross-Customer Isolation', () => {
    it('Customer A cannot read Customer B order details (404 Not Found / Unauthorized)', async () => {
      const res = await request(app)
        .get(`/api/v1/orders/${orderCustomerB._id}`)
        .set('Authorization', `Bearer ${tokenCustomerA}`);
      expect(res.status).toBe(404);
    });

    it('Customer A cannot download Customer B invoice (404 Not Found)', async () => {
      const res = await request(app)
        .get(`/api/v1/orders/${orderCustomerB._id}/invoice`)
        .set('Authorization', `Bearer ${tokenCustomerA}`);
      expect(res.status).toBe(404);
    });

    it('Customer A cannot cancel Customer B order (404 Not Found)', async () => {
      const res = await request(app)
        .patch(`/api/v1/orders/${orderCustomerB._id}/cancel`)
        .set('Authorization', `Bearer ${tokenCustomerA}`);
      expect(res.status).toBe(404);
    });

    it('Customer A cannot update Customer B address (404 Not Found or unauthorized)', async () => {
      const res = await request(app)
        .put(`/api/v1/addresses/${addressCustomerB._id}`)
        .set('Authorization', `Bearer ${tokenCustomerA}`)
        .send({ city: 'Malicious Edit' });
      expect(res.status).toBe(404);
    });

    it('Customer A cannot delete Customer B address (404 Not Found or unauthorized)', async () => {
      const res = await request(app)
        .delete(`/api/v1/addresses/${addressCustomerB._id}`)
        .set('Authorization', `Bearer ${tokenCustomerA}`);
      expect(res.status).toBe(404);
    });
  });

  describe('2. Vertical Privilege Separation: Customer vs Admin Endpoints', () => {
    it('Anonymous user is rejected from admin dashboard statistics (401 Unauthorized)', async () => {
      const res = await request(app).get('/api/v1/dashboard/stats');
      expect(res.status).toBe(401);
    });

    it('Customer A is rejected from admin dashboard statistics (403 Forbidden)', async () => {
      const res = await request(app)
        .get('/api/v1/dashboard/stats')
        .set('Authorization', `Bearer ${tokenCustomerA}`);
      expect(res.status).toBe(403);
    });

    it('Customer A is rejected from admin orders listing (403 Forbidden)', async () => {
      const res = await request(app)
        .get('/api/v1/orders/admin/all')
        .set('Authorization', `Bearer ${tokenCustomerA}`);
      expect(res.status).toBe(403);
    });

    it('Customer A is rejected from admin customer management (403 Forbidden)', async () => {
      const res = await request(app)
        .get('/api/v1/users/admin/all')
        .set('Authorization', `Bearer ${tokenCustomerA}`);
      expect(res.status).toBe(403);
    });

    it('Customer A is rejected from admin banner management (403 Forbidden)', async () => {
      const res = await request(app)
        .get('/api/v1/cms/banners')
        .set('Authorization', `Bearer ${tokenCustomerA}`);
      expect(res.status).toBe(403);
    });

    it('Admin can access admin dashboard statistics (200 OK)', async () => {
      const res = await request(app)
        .get('/api/v1/dashboard/stats')
        .set('Authorization', `Bearer ${tokenAdmin}`);
      expect([200, 304]).toContain(res.status);
    });
  });

  describe('3. Mass Assignment Defense', () => {
    it('Customer cannot escalate role to admin or superadmin via profile update', async () => {
      const res = await request(app)
        .patch('/api/v1/auth/profile')
        .set('Authorization', `Bearer ${tokenCustomerA}`)
        .send({ role: 'superadmin', loyaltyPoints: 50000 });
      expect(res.status).toBe(200);

      // Verify DB record was not mutated
      const refreshed = await User.findById(customerA._id);
      expect(refreshed.role).toBe('user');
      expect(refreshed.loyaltyPoints).toBe(0);
    });
  });

  describe('4. Order State Machine & Integrity', () => {
    it('Anonymous user cannot accept or update order status (401 Unauthorized)', async () => {
      const res = await request(app)
        .patch(`/api/v1/orders/admin/${orderCustomerB._id}/status`)
        .send({ status: 'shipped' });
      expect(res.status).toBe(401);
    });

    it('Customer cannot update order status (403 Forbidden)', async () => {
      const res = await request(app)
        .patch(`/api/v1/orders/admin/${orderCustomerB._id}/status`)
        .set('Authorization', `Bearer ${tokenCustomerA}`)
        .send({ status: 'shipped' });
      expect(res.status).toBe(403);
    });
  });
});
