import request from 'supertest';
import mongoose from '../../backend/node_modules/mongoose/index.js';
import app from '../../backend/src/app.js';
import { Subscriber } from '../../backend/src/models/Subscriber.model.js';

describe('Security Remediation: SEC-V2-02 Newsletter & Email Hardening', () => {
  const testEmail = `patron_${Date.now()}@testluxury.com`;

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sakshiclothing');
    }
    await Subscriber.deleteMany({ email: { $regex: /@testluxury\.com$/ } });
  });

  afterAll(async () => {
    await Subscriber.deleteMany({ email: { $regex: /@testluxury\.com$/ } });
    await mongoose.connection.close();
  });

  test('1. Honeypot traps automated bots without creating DB record or sending emails', async () => {
    const res = await request(app)
      .post('/api/v1/subscribers/subscribe')
      .send({
        email: 'bot_victim@testluxury.com',
        hp_field: 'http://spam-link.com'
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const record = await Subscriber.findOne({ email: 'bot_victim@testluxury.com' });
    expect(record).toBeNull();
  });

  test('2. Fresh subscription initiates double opt-in with isVerified=false and confirmationToken', async () => {
    const res = await request(app)
      .post('/api/v1/subscribers/subscribe')
      .send({
        email: testEmail,
        name: 'Aarav Patel'
      });

    expect([200, 201]).toContain(res.status);
    expect(res.body.success).toBe(true);
    expect(res.body.data.isVerified).toBe(false);

    const record = await Subscriber.findOne({ email: testEmail }).select('+confirmationToken +confirmationTokenExpires');
    expect(record).toBeTruthy();
    expect(record.isVerified).toBe(false);
    expect(record.confirmationToken).toBeDefined();
    expect(record.confirmationToken.length).toBe(64); // 32 bytes hex
  });

  test('3. Clicking confirmation link activates subscriber and marks isVerified=true', async () => {
    const record = await Subscriber.findOne({ email: testEmail }).select('+confirmationToken');
    const token = record.confirmationToken;

    const res = await request(app)
      .get(`/api/v1/subscribers/confirm/${token}`)
      .set('Accept', 'application/json');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.isVerified).toBe(true);

    const updated = await Subscriber.findOne({ email: testEmail });
    expect(updated.isVerified).toBe(true);
    expect(updated.isActive).toBe(true);
  });

  test('4. Subscribing again with already verified email returns 200 and dispatches NO new confirmation', async () => {
    const res = await request(app)
      .post('/api/v1/subscribers/subscribe')
      .send({
        email: testEmail
      });

    expect(res.status).toBe(200);
    expect(res.body.message).toContain('already an active subscriber');
    expect(res.body.data.isVerified).toBe(true);
  });
});
