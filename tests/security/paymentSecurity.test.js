import crypto from 'crypto';
import mongoose from '../../backend/node_modules/mongoose/index.js';
import razorpayAdapter from '../../backend/src/services/adapters/razorpay.adapter.js';
import paymentService from '../../backend/src/services/payment.service.js';
import WebhookEvent from '../../backend/src/models/WebhookEvent.model.js';

describe('Security Remediation: SEC-V2-05 Timing-Safe Signatures & Webhook Replay Protection', () => {
  const dummySecret = 'test_webhook_secret_987654321';

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/sakshiclothing');
    }
    await WebhookEvent.deleteMany({ eventId: { $regex: /^test_sec_/ } });
  });

  afterAll(async () => {
    await WebhookEvent.deleteMany({ eventId: { $regex: /^test_sec_/ } });
    await mongoose.connection.close();
  });

  test('1. Valid payment signature passes timingSafeEqual comparison', () => {
    process.env.RAZORPAY_KEY_SECRET = dummySecret;
    const orderId = 'order_test_123';
    const paymentId = 'pay_test_456';
    const text = `${orderId}|${paymentId}`;
    const validSignature = crypto.createHmac('sha256', dummySecret).update(text).digest('hex');

    expect(razorpayAdapter.verifyPaymentSignature(orderId, paymentId, validSignature)).toBe(true);
  });

  test('2. Forged payment signature fails timingSafeEqual', () => {
    process.env.RAZORPAY_KEY_SECRET = dummySecret;
    const orderId = 'order_test_123';
    const paymentId = 'pay_test_456';
    const forgedSignature = 'a'.repeat(64);

    expect(razorpayAdapter.verifyPaymentSignature(orderId, paymentId, forgedSignature)).toBe(false);
  });

  test('3. Signature with mismatched byte length safely returns false without throwing RangeError', () => {
    process.env.RAZORPAY_KEY_SECRET = dummySecret;
    expect(razorpayAdapter.verifyPaymentSignature('order_test_123', 'pay_test_456', 'short')).toBe(false);
    expect(razorpayAdapter.verifyPaymentSignature('order_test_123', 'pay_test_456', '')).toBe(false);
    expect(razorpayAdapter.verifyPaymentSignature('order_test_123', 'pay_test_456', null)).toBe(false);
  });

  test('4. Webhook replay protection blocks duplicate webhook event execution', async () => {
    const eventId = `test_sec_evt_${Date.now()}`;
    const bodyObj = {
      event_id: eventId,
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_replay_test_001',
            order_id: 'order_nonexistent_999',
            amount: 50000
          }
        }
      }
    };
    const bodyStr = JSON.stringify(bodyObj);
    const signature = crypto.createHmac('sha256', dummySecret).update(bodyStr).digest('hex');

    // First arrival: processes event and saves WebhookEvent
    try {
      await paymentService.processWebhook('razorpay', bodyStr, signature, dummySecret);
    } catch (e) {
      // Order not found is expected downstream, but WebhookEvent must be created
    }

    const savedRecord = await WebhookEvent.findOne({ eventId });
    expect(savedRecord).toBeTruthy();

    // Replay arrival: identical eventId is recognized as duplicate and suppressed
    const replayResult = await paymentService.processWebhook('razorpay', bodyStr, signature, dummySecret);
    expect(replayResult).toEqual({ duplicate: true });
  });
});
