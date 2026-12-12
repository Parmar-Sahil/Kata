import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { EventModel } from '../../src/modules/events/event.model';
import { insertEvent } from '../helpers/events';
import { createUser, type TestUser } from '../helpers/factories';

// Low limits so the tests stay fast; the real limits come from the environment.
const limitedApp = () => createApp({ rateLimits: { login: 3, register: 2, booking: 2 } });

const badLogin = (app: ReturnType<typeof createApp>, email: string) =>
  request(app).post('/api/auth/login').send({ email, password: 'wrong-password' });

describe('rate limiting', () => {
  let user: TestUser;

  beforeEach(async () => {
    user = await createUser();
  });

  it('blocks repeated login attempts for the same email with 429', async () => {
    const app = limitedApp();
    for (let attempt = 0; attempt < 3; attempt++) {
      expect((await badLogin(app, 'victim@example.com')).status).toBe(401);
    }

    const blocked = await badLogin(app, 'victim@example.com');

    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('TOO_MANY_REQUESTS');
    expect(blocked.headers['retry-after']).toBeDefined();
  });

  it('only counts failed logins, so signing in and out repeatedly never locks someone out', async () => {
    const app = limitedApp();
    const goodLogin = () => request(app).post('/api/auth/login').send({ email: user.email, password: 'password123' });

    // The limit in limitedApp() is 3.
    for (let attempt = 0; attempt < 5; attempt++) {
      expect((await goodLogin()).status).toBe(200);
    }
  });

  it('counts login attempts per email, so other accounts are not locked out', async () => {
    const app = limitedApp();
    for (let attempt = 0; attempt < 3; attempt++) await badLogin(app, 'victim@example.com');

    expect((await badLogin(app, 'someone-else@example.com')).status).toBe(401);
  });

  it('limits account sign-ups', async () => {
    const app = limitedApp();
    const register = (n: number) =>
      request(app)
        .post('/api/auth/register')
        .send({ name: `Person ${n}`, email: `person${n}@example.com`, password: 'Password123' });

    expect((await register(1)).status).toBe(201);
    expect((await register(2)).status).toBe(201);
    const blocked = await register(3);

    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('TOO_MANY_REQUESTS');
  });

  it('limits booking requests and leaves seats untouched when blocked', async () => {
    const app = limitedApp();
    const event = await insertEvent({ seatsAvailable: 20 });
    const book = () =>
      request(app).post(`/api/events/${event.id}/book`).set('Authorization', user.auth).send({ tickets: 1 });

    expect((await book()).status).toBe(201);
    expect((await book()).status).toBe(201);
    const blocked = await book();

    expect(blocked.status).toBe(429);
    expect((await EventModel.findById(event.id))!.seatsAvailable).toBe(18);
  });

  it('does not limit anything when the limits are switched off (the test default)', async () => {
    const app = createApp();
    for (let attempt = 0; attempt < 6; attempt++) {
      expect((await badLogin(app, 'victim@example.com')).status).toBe(401);
    }
  });
});
