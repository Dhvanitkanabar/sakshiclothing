import request from 'supertest';
import fs from 'fs';
import path from 'path';
import app from '../../backend/src/app.js';

describe('App Stabilization V2: Health Handshake, Proxy Geocoding & Client Libs', () => {

  test('1. GET /api/v1/health returns version 1.0.3 and valid metadata payload', async () => {
    const res = await request(app).get('/api/v1/health');
    // Note: status may be 200 (connected) or 503 (disconnected db in unit test), but version payload is always returned
    expect(res.body.version).toBe('1.0.3');
    expect(res.body.minAppVersion).toBe('1.0.0');
    expect(res.body.featureFlags).toBeDefined();
    expect(res.body.featureFlags.ordersInitiate).toBe(true);
    expect(res.body.featureFlags.upiPayments).toBe(true);
  });

  test('2. GET /api/v1/app-version returns version compatibility status', async () => {
    const res = await request(app).get('/api/v1/app-version?clientVersion=1.0.3');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.latestVersion).toBe('1.0.3');
    expect(res.body.data.updateRequired).toBe(false);

    // Old client version check
    const oldRes = await request(app).get('/api/v1/app-version?clientVersion=0.9.0');
    expect(oldRes.status).toBe(200);
    expect(oldRes.body.data.updateRequired).toBe(true);
  });

  test('3. POST /api/v1/orders/initiate exists and rejects unauthenticated callers with 401', async () => {
    const res = await request(app)
      .post('/api/v1/orders/initiate')
      .send({ orderId: 'test_order_123' });
    // Must be 401 Unauthorized (route exists and requires authentication), never 404
    expect(res.status).toBe(401);
  });

  test('4. GET /api/v1/addresses/reverse-geocode rejects missing lat/lng with 400', async () => {
    const res = await request(app).get('/api/v1/addresses/reverse-geocode');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Valid lat and lng query parameters required');
  });

  test('5. Offline pincodeLookup module exists and defines 6-digit postal mapping', () => {
    const pincodeFile = path.resolve('frontend/customer/src/lib/pincodeLookup.ts');
    expect(fs.existsSync(pincodeFile)).toBe(true);
    const content = fs.readFileSync(pincodeFile, 'utf8');
    expect(content).toContain('lookupIndianPincode');
    expect(content).toContain('394');
    expect(content).toContain('Surat');
    expect(content).toContain('Gujarat');
  });

  test('6. errorMapper module exists and maps technical errors into friendly user copy', () => {
    const errorMapperFile = path.resolve('frontend/customer/src/lib/errorMapper.ts');
    expect(fs.existsSync(errorMapperFile)).toBe(true);
    const content = fs.readFileSync(errorMapperFile, 'utf8');
    expect(content).toContain('mapErrorMessage');
    expect(content).toContain('route not found');
    expect(content).toContain('payment service is currently synchronizing');
    expect(content).toContain('Location access is turned off');
  });

});
