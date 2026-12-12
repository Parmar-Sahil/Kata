import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app';
import { errorHandler } from '../../src/middleware/errorHandler';

const app = createApp();

afterEach(() => {
  vi.restoreAllMocks();
});

describe('error handling', () => {
  it('returns a JSON 404 for unknown routes', async () => {
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body.error).toMatchObject({ code: 'ROUTE_NOT_FOUND' });
  });

  it('returns 400 for a malformed JSON body', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "a@b.com", ');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });

  it('returns 413 for an oversized body', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'x'.repeat(20_000), email: 'big@example.com', password: 'password123' });

    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('hides internal details of unexpected errors behind a generic 500', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const brokenApp = express();
    brokenApp.get('/boom', () => {
      throw new Error('database password is hunter2');
    });
    brokenApp.use(errorHandler);

    const response = await request(brokenApp).get('/boom');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
    });
    expect(JSON.stringify(response.body)).not.toContain('hunter2');
  });
});
