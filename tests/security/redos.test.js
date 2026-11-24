import request from 'supertest';
import mongoose from '../../backend/node_modules/mongoose/index.js';
import app from '../../backend/src/app.js';
import jwt from '../../backend/node_modules/jsonwebtoken/index.js';
import User from '../../backend/src/models/User.model.js';

describe('Security Remediation: SEC-V2-03 ReDoS and Regex Injection Hardening', () => {
  let adminToken;
  let adminUser;
  const JWT_SECRET = process.env.JWT_SECRET || 'secret-access';

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sakshiclothing');
    }
    await User.deleteMany({ email: 'sec_redos_admin@test.com' });

    adminUser = await User.create({
      fullName: 'ReDoS Test Admin',
      email: 'sec_redos_admin@test.com',
      clerkUserId: 'clerk_test_redos_admin',
      role: 'admin',
      isActive: true,
      isBlocked: false
    });

    adminToken = jwt.sign(
      { id: adminUser._id },
      JWT_SECRET,
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    await User.deleteMany({ email: 'sec_redos_admin@test.com' });
    await mongoose.connection.close();
  });

  test('1. Malformed regex query ?q=( does NOT crash the server with 500', async () => {
    const res = await request(app)
      .get('/api/v1/search/admin?q=%28')
      .set('Authorization', `Bearer ${adminToken}`);

    // Must not be 500
    expect(res.status).not.toBe(500);
    expect([200, 400]).toContain(res.status);
  });

  test('2. Catastrophic backtracking pattern (a+)+$ is safely treated as literal text', async () => {
    const res = await request(app)
      .get('/api/v1/search/admin?q=%28a%2B%29%2B%24')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).not.toBe(500);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.products).toEqual([]);
  });

  test('3. Query exceeding 64 characters is cleanly rejected with 400 Bad Request', async () => {
    const longQuery = 'a'.repeat(65);
    const res = await request(app)
      .get(`/api/v1/search/admin?q=${longQuery}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/cannot exceed 64 characters/i);
  });

  test('4. Product catalog category filter with special regex char ?category=( lehenga does not crash', async () => {
    const res = await request(app)
      .get('/api/v1/products?category=%28lehenga');

    expect(res.status).not.toBe(500);
    expect(res.status).toBe(200);
  });
});
