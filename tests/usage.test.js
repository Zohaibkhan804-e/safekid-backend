import { describe, it, expect, beforeEach, afterAll } from '@jest/globals';
import { api, resetDb, closeDb, bearer, registerParent, pairDevice } from './helpers.js';

let parentToken;
let deviceId;
let deviceToken;

const events = [
  {
    id: '3f2c1a10-5b7e-4c1a-9d11-000000000001',
    package: 'com.google.android.youtube',
    startedAt: '2026-11-27T10:00:00Z',
    durationS: 1200,
  },
  {
    id: '3f2c1a10-5b7e-4c1a-9d11-000000000002',
    package: 'com.whatsapp',
    startedAt: '2026-11-27T11:00:00Z',
    durationS: 300,
  },
];

const upload = (body = { events }, token = deviceToken) =>
  api().post('/api/v1/device/usage').set(bearer(token)).send(body);

beforeEach(async () => {
  await resetDb();
  parentToken = await registerParent();
  ({ deviceId, deviceToken } = await pairDevice(parentToken));
});
afterAll(closeDb);

describe('Usage', () => {
  it('accepts a batch of events', async () => {
    const res = await upload();
    expect(res.status).toBe(201);
    expect(res.body.accepted).toHaveLength(2);
  });

  it('does not store duplicates when the phone retries', async () => {
    await upload();
    const second = await upload();
    expect(second.status).toBe(201);
    expect(second.body.accepted).toHaveLength(2);

    const list = await api().get(`/api/v1/devices/${deviceId}/usage`).set(bearer(parentToken));
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(2);
  });

  it('rejects an empty batch with 400', async () => {
    const res = await upload({ events: [] });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
  });

  it('rejects an event with an invalid id with 400', async () => {
    const res = await upload({ events: [{ ...events[0], id: 'abc' }] });
    expect(res.status).toBe(400);
  });

  it('returns the per-app summary with the biggest app first', async () => {
    await upload();
    const res = await api()
      .get(`/api/v1/devices/${deviceId}/usage/summary`)
      .set(bearer(parentToken));
    expect(res.status).toBe(200);
    expect(res.body[0].package).toBe('com.google.android.youtube');
    expect(res.body[0].totalSeconds).toBe(1200);
    expect(res.body[1].package).toBe('com.whatsapp');
  });

  it("hides one parent's usage from another parent with 404", async () => {
    await upload();
    const parent2 = await registerParent('parent2@test.com');
    const res = await api().get(`/api/v1/devices/${deviceId}/usage`).set(bearer(parent2));
    expect(res.status).toBe(404);
  });

  it('does not let a parent token upload usage', async () => {
    const res = await upload({ events }, parentToken);
    expect(res.status).toBe(403);
  });
});