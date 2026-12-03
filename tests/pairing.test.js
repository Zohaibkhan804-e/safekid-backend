import { describe, it, expect, beforeEach, afterAll } from '@jest/globals';
import {
  api, pool, resetDb, closeDb, bearer, registerParent, getCode, pairDevice,
} from './helpers.js';

beforeEach(resetDb);
afterAll(closeDb);

describe('Pairing', () => {
  it('generates a 6-digit code for a parent', async () => {
    const token = await registerParent();
    const res = await api().post('/api/v1/devices/pairing-codes').set(bearer(token));
    expect(res.status).toBe(201);
    expect(res.body.code).toMatch(/^\d{6}$/);
  });

  it('pairs a device and the parent sees it in the list', async () => {
    const parentToken = await registerParent();
    const { deviceId } = await pairDevice(parentToken);
    const res = await api().get('/api/v1/devices').set(bearer(parentToken));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].id).toBe(deviceId);
    expect(res.body[0].name).toBe('Test Phone');
  });

  it('rejects a reused code with 400 INVALID_CODE', async () => {
    const parentToken = await registerParent();
    const { code } = await pairDevice(parentToken);
    const res = await api()
      .post('/api/v1/devices/pair')
      .send({ code, deviceName: 'Second Phone' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_CODE');
  });

  it('rejects an expired code', async () => {
    const parentToken = await registerParent();
    const code = await getCode(parentToken);
    await pool.query("UPDATE pairing_codes SET expires_at = now() - interval '1 minute'");
    const res = await api().post('/api/v1/devices/pair').send({ code, deviceName: 'Late Phone' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_CODE');
  });

  it('rejects a code that was never issued', async () => {
    const res = await api()
      .post('/api/v1/devices/pair')
      .send({ code: '000000', deviceName: 'Phone' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_CODE');
  });

  it('rejects a pair request without a code', async () => {
    const res = await api().post('/api/v1/devices/pair').send({ deviceName: 'Phone' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
  });

  it('blocks a device token on a parent route with 403', async () => {
    const parentToken = await registerParent();
    const { deviceToken } = await pairDevice(parentToken);
    const res = await api().get('/api/v1/devices').set(bearer(deviceToken));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('WRONG_ROLE');
  });

  it('blocks a request without a token with 401', async () => {
    const res = await api().get('/api/v1/devices');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('NO_TOKEN');
  });

  it('does not show one parent the devices of another parent', async () => {
    const parent1 = await registerParent('parent1@test.com');
    const parent2 = await registerParent('parent2@test.com');
    await pairDevice(parent1);
    const res = await api().get('/api/v1/devices').set(bearer(parent2));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(0);
  });
});