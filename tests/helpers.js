import request from 'supertest';
import app from '../src/app.js';
import { pool } from '../src/common/db.js';

export { pool };

export const api = () => request(app);

export const resetDb = () =>
  pool.query(
    'TRUNCATE usage_events, policy_acks, policies, pairing_codes, devices, parents RESTART IDENTITY CASCADE'
  );

export const closeDb = () => pool.end();

export const bearer = (token) => ({ Authorization: `Bearer ${token}` });

export const registerParent = async (email = 'parent1@test.com') => {
  const res = await api()
    .post('/api/v1/auth/register')
    .send({ email, password: 'password123' });
  return res.body.token;
};

export const getCode = async (parentToken) => {
  const res = await api()
    .post('/api/v1/devices/pairing-codes')
    .set(bearer(parentToken));
  return res.body.code;
};

export const pairDevice = async (parentToken) => {
  const code = await getCode(parentToken);
  const res = await api()
    .post('/api/v1/devices/pair')
    .send({ code, deviceName: 'Test Phone', model: 'Pixel 6' });
  return { code, deviceId: res.body.deviceId, deviceToken: res.body.token };
};

export const youtubePolicy = {
  schemaVersion: 1,
  rules: [{ type: 'app_block', package: 'com.google.android.youtube', mode: 'block' }],
};