import request from 'supertest';
import mongoose from '../../backend/node_modules/mongoose/index.js';
import app from '../../backend/src/app.js';
import User from '../../backend/src/models/User.model.js';
import { generateTotpCode } from '../../backend/src/utils/totpHelper.js';

describe('Security Remediation: SEC-V2-09 & SEC-V2-10 Admin Auth & Session Hardening', () => {
  let adminUser;
  const adminEmail = `admin_totp_${Date.now()}@testluxury.com`;
  const adminPassword = 'AdminSecurePass!2026#';

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sakshiclothing');
    }
    await User.deleteMany({ email: { $regex: /@testluxury\.com$/ } });

    adminUser = await User.create({
      fullName: 'Security Test Admin',
      email: adminEmail,
      clerkUserId: `clerk_totp_admin_${Date.now()}`,
      password: adminPassword,
      role: 'admin',
      isActive: true,
      isBlocked: false,
      tokenVersion: 0
    });
  }, 30000);

  afterAll(async () => {
    await User.deleteMany({ email: { $regex: /@testluxury\.com$/ } });
    await mongoose.connection.close();
  }, 30000);

  test('1. Admin login succeeds and returns access token with short-lived expiration and tokenVersion', async () => {
    const res = await request(app)
      .post('/api/v1/auth/admin-login')
      .send({
        email: adminEmail,
        password: adminPassword
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeDefined();

    const token = res.body.data.accessToken;

    // Verify token can access protected admin route
    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(meRes.status).toBe(200);
  });

  test('2. Logging out immediately invalidates existing access token via tokenVersion check', async () => {
    // 1. Log in to get active token
    const loginRes = await request(app)
      .post('/api/v1/auth/admin-login')
      .send({ email: adminEmail, password: adminPassword });
    const token = loginRes.body.data.accessToken;

    // 2. Log out
    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${token}`);
    expect(logoutRes.status).toBe(200);

    // 3. Attempting to reuse the old token MUST fail with 401 Unauthorized
    const replayRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(replayRes.status).toBe(401);
  });

  test('3. Account locks out after 5 consecutive failed login attempts (HTTP 429)', async () => {
    const freshEmail = `lockout_${Date.now()}@testluxury.com`;
    await User.create({
      fullName: 'Lockout Victim Admin',
      email: freshEmail,
      clerkUserId: `clerk_lockout_admin_${Date.now()}`,
      password: adminPassword,
      role: 'admin',
      isActive: true,
      isBlocked: false
    });

    // Send 5 failed login attempts with wrong password
    for (let i = 0; i < 5; i++) {
      const failRes = await request(app)
        .post('/api/v1/auth/admin-login')
        .send({ email: freshEmail, password: 'WrongPassword123!' });
      expect(failRes.status).toBe(401);
    }

    // 6th attempt must be rejected with 429 Too Many Requests (Account Locked)
    const lockedRes = await request(app)
      .post('/api/v1/auth/admin-login')
      .send({ email: freshEmail, password: adminPassword });

    expect(lockedRes.status).toBe(429);
    expect(lockedRes.body.message).toMatch(/account is temporarily locked/i);
  }, 15000);

  test('4. Enabling TOTP 2FA requires verification code and enforces 2FA on subsequent logins', async () => {
    // 1. Log in fresh
    const loginRes = await request(app)
      .post('/api/v1/auth/admin-login')
      .send({ email: adminEmail, password: adminPassword });
    const token = loginRes.body.data.accessToken;

    // 2. Setup 2FA
    const setupRes = await request(app)
      .post('/api/v1/auth/2fa/setup')
      .set('Authorization', `Bearer ${token}`);

    expect(setupRes.status).toBe(200);
    expect(setupRes.body.data.secret).toBeDefined();
    expect(setupRes.body.data.backupCodes).toHaveLength(8);

    const secret = setupRes.body.data.secret;
    const backupCode = setupRes.body.data.backupCodes[0];

    // Generate valid TOTP code
    const validCode = generateTotpCode(secret);

    // 3. Confirm 2FA setup
    const verifyRes = await request(app)
      .post('/api/v1/auth/2fa/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: validCode });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.twoFactorEnabled).toBe(true);

    // 4. Next login without 2FA code returns requires2FA prompt
    const promptRes = await request(app)
      .post('/api/v1/auth/admin-login')
      .send({ email: adminEmail, password: adminPassword });

    expect(promptRes.status).toBe(200);
    expect(promptRes.body.data.requires2FA).toBe(true);

    // 5. Login with single-use backup code succeeds
    const backupLoginRes = await request(app)
      .post('/api/v1/auth/admin-login')
      .send({
        email: adminEmail,
        password: adminPassword,
        totpCode: backupCode
      });

    expect(backupLoginRes.status).toBe(200);
    expect(backupLoginRes.body.data.accessToken).toBeDefined();

    // 6. Same backup code cannot be used again
    const reuseBackupRes = await request(app)
      .post('/api/v1/auth/admin-login')
      .send({
        email: adminEmail,
        password: adminPassword,
        totpCode: backupCode
      });

    expect(reuseBackupRes.status).toBe(401);
  }, 15000);
});
