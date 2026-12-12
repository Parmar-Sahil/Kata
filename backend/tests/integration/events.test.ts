import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { daysFromNow, eventPayload } from '../helpers/events';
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

  it.each([
    ['missing name', { name: undefined }, 'name'],
    ['blank venue', { venue: '  ' }, 'venue'],
    ['unknown category', { category: 'PARTY' }, 'category'],
    ['invalid date', { startsAt: 'not-a-date' }, 'startsAt'],
    ['date in the past', { startsAt: daysFromNow(-1).toISOString() }, 'startsAt'],
    ['negative price', { ticketPrice: -1 }, 'ticketPrice'],
    ['price with more than 2 decimals', { ticketPrice: 10.555 }, 'ticketPrice'],
    ['price sent as a string', { ticketPrice: '100' }, 'ticketPrice'],
    ['fractional seats', { seatsAvailable: 2.5 }, 'seatsAvailable'],
    ['negative seats', { seatsAvailable: -5 }, 'seatsAvailable'],
    ['code with spaces', { code: 'ROCK 24' }, 'code'],
  ])('rejects %s with 400', async (_case, override, field) => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', admin.auth)
      .send(eventPayload(override));

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })]),
    );
  });

  it('accepts lower-case category and code input and normalises them', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', admin.auth)
      .send(eventPayload({ code: 'jazz-01', category: 'theatre' }));

    expect(response.status).toBe(201);
    expect(response.body.event).toMatchObject({ code: 'JAZZ-01', category: 'THEATRE' });
  });

  it('rejects a duplicate event code with 409, ignoring letter case', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', admin.auth)
      .send(eventPayload({ code: 'ROCK-24' }));

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', admin.auth)
      .send(eventPayload({ code: 'rock-24' }));

    expect(response.status).toBe(409);
    expect(response.body.error).toMatchObject({
      code: 'DUPLICATE_EVENT_CODE',
      message: expect.stringContaining('ROCK-24'),
    });
  });
});
