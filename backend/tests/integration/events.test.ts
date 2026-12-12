import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { eventPayload } from '../helpers/events';
import { createAdmin, createUser, type TestUser } from '../helpers/factories';

const app = createApp();

let admin: TestUser;
let user: TestUser;

beforeEach(async () => {
  admin = await createAdmin();
  user = await createUser();
});

describe('POST /api/events', () => {
  it('lets an admin create an event and returns it with an id', async () => {
    const payload = eventPayload({ code: 'ROCK-24', name: 'Rock Night' });

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', admin.auth)
      .send(payload);

    expect(response.status).toBe(201);
    expect(response.body.event).toEqual({
      id: expect.any(String),
      code: 'ROCK-24',
      name: 'Rock Night',
      venue: payload.venue,
      category: 'CONCERT',
      startsAt: payload.startsAt,
      ticketPrice: 1499.5,
      seatsAvailable: 100,
    });
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).post('/api/events').send(eventPayload());

    expect(response.status).toBe(401);
  });

  it('returns 403 for a regular user', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', user.auth)
      .send(eventPayload());

    expect(response.status).toBe(403);
  });
});
