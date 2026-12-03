import { describe, it, expect, beforeEach, afterAll } from '@jest/globals';
import { api, resetDb, closeDb } from './helpers.js';

beforeEach(resetDb);
afterAll(closeDb);

describe('Auth', () => {
  it('registers a parent and returns a token', async () => {
    const res = await api()
      .post('/api/v1/auth/register')
      .send({ email: 'a@test.com', password: 'password123' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
  });

  it('rejects a duplicate email with 409', async () => {
    const body = { email: 'a@test.com', password: 'password123' };
    await api().post('/api/v1/auth/register').send(body);
    const res = await api().post('/api/v1/auth/register').send(body);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('rejects a short password with 400', async () => {
    const res = await api()
      .post('/api/v1/auth/register')
      .send({ email: 'a@test.com', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION');
  });

  it('logs in with the correct password', async () => {
    const body = { email: 'a@test.com', password: 'password123' };
    await api().post('/api/v1/auth/register').send(body);
    const res = await api().post('/api/v1/auth/login').send(body);
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('rejects a wrong password with 401', async () => {
    await api().post('/api/v1/auth/register').send({ email: 'a@test.com', password: 'password123' });
    const res = await api()
      .post('/api/v1/auth/login')
      .send({ email: 'a@test.com', password: 'wrong-password' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('BAD_CREDENTIALS');
  });
});