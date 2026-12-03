import { describe, it, expect, beforeEach, afterAll } from '@jest/globals';
import {
  api, resetDb, closeDb, bearer, registerParent, pairDevice, youtubePolicy,
} from './helpers.js';

let parentToken;
let deviceId;
let deviceToken;

const savePolicy = (body = youtubePolicy, token = parentToken, id = deviceId) =>
  api().put(`/api/v1/devices/${id}/policy`).set(bearer(token)).send(body);

const getStatus = () =>
  api().get(`/api/v1/devices/${deviceId}/policy-status`).set(bearer(parentToken));

const sendAck = (body) =>
  api().post('/api/v1/device/policy/ack').set(bearer(deviceToken)).send(body);

beforeEach(async () => {
  await resetDb();
  parentToken = await registerParent();
  ({ deviceId, deviceToken } = await pairDevice(parentToken));
});
afterAll(closeDb);

describe('Policy', () => {
  it('saves a YouTube block as version 1', async () => {
    const res = await savePolicy();
    expect(res.status).toBe(201);
    expect(res.body.version).toBe(1);
  });

  it('increments the version on every save', async () => {
    await savePolicy();
    const res = await savePolicy();
    expect(res.body.version).toBe(2);
  });

  it('rejects an invalid policy with 400', async () => {
    const res = await savePolicy({ rules: 'hello' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
  });

  it("hides one parent's device from another parent with 404", async () => {
    const parent2 = await registerParent('parent2@test.com');
    const res = await savePolicy(youtubePolicy, parent2);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('DEVICE_NOT_FOUND');
  });

  it('does not let a device token save a policy', async () => {
    const res = await savePolicy(youtubePolicy, deviceToken);
    expect(res.status).toBe(403);
  });

  it('lets the device fetch the newest policy', async () => {
    await savePolicy();
    const res = await api().get('/api/v1/device/policy?currentVersion=0').set(bearer(deviceToken));
    expect(res.status).toBe(200);
    expect(res.body.upToDate).toBe(false);
    expect(res.body.version).toBe(1);
    expect(res.body.rules[0].package).toBe('com.google.android.youtube');
  });

  it('tells the device it is up to date when it has the latest version', async () => {
    await savePolicy();
    const res = await api().get('/api/v1/device/policy?currentVersion=1').set(bearer(deviceToken));
    expect(res.body.upToDate).toBe(true);
  });

  it('shows pending and then applied after the device acknowledges', async () => {
    await savePolicy();
    expect((await getStatus()).body.status).toBe('pending');

    const ack = await sendAck({ version: 1, status: 'applied' });
    expect(ack.status).toBe(200);

    const status = await getStatus();
    expect(status.body.status).toBe('applied');
    expect(status.body.latestVersion).toBe(1);
  });

  it('shows unsupported with a detail message', async () => {
    await savePolicy();
    await sendAck({ version: 1, status: 'unsupported', detail: 'Rule not enforceable' });
    const status = await getStatus();
    expect(status.body.status).toBe('unsupported');
    expect(status.body.lastAck.detail).toBe('Rule not enforceable');
  });

  it('rejects an acknowledgment of an old version with 409', async () => {
    await savePolicy();
    await savePolicy();
    const res = await sendAck({ version: 1, status: 'applied' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('STALE_VERSION');
  });
});