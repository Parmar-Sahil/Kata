import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { EventModel } from '../../src/modules/events/event.model';
import { MAX_SEATS } from '../../src/modules/events/events.schemas';
import { daysFromNow, eventPayload, insertEvent } from '../helpers/events';
import { createAdmin, createUser, type TestUser } from '../helpers/factories';

const app = createApp();

let admin: TestUser;
let user: TestUser;

beforeEach(async () => {
  admin = await createAdmin();
  user = await createUser();
});

describe('validation messages', () => {
  it('returns the first field problem as the error message, not a generic one', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', admin.auth)
      .send(eventPayload({ name: 'x'.repeat(130) }));

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.message).toBe('Name must be at most 120 characters');
  });
});

describe('booking limits', () => {
  it('refuses more than 10 tickets in one booking', async () => {
    const event = await insertEvent({ seatsAvailable: 50 });

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', user.auth)
      .send({ tickets: 11 });

    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('You can book at most 10 tickets at a time');
    expect((await EventModel.findById(event.id))!.seatsAvailable).toBe(50);
  });
});

describe('add seats limit', () => {
  it('refuses to push the total above the seat limit and leaves seats unchanged', async () => {
    const event = await insertEvent({ seatsAvailable: MAX_SEATS - 5 });

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', admin.auth)
      .send({ seats: 10 });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('SEAT_LIMIT_REACHED');
    expect((await EventModel.findById(event.id))!.seatsAvailable).toBe(MAX_SEATS - 5);
  });
});

describe('event start dates', () => {
  it.each([['a bare year', '2030'], ['a timestamp number', daysFromNow(30).getTime()], ['a date without time', '2030-05-01']])(
    'rejects %s and asks for a full ISO date-time',
    async (_label, startsAt) => {
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', admin.auth)
        .send(eventPayload({ startsAt }));

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    },
  );
});

describe('passwords', () => {
  it('rejects passwords longer than bcrypt can use (72 bytes)', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Long Pass', email: 'long@example.com', password: 'a'.repeat(73) });

    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('Password must be at most 72 characters');
  });
});

describe('tokens', () => {
  it('only accepts HS256 tokens', async () => {
    const token = jwt.sign({ role: 'USER' }, process.env.JWT_SECRET!, { subject: user.id, algorithm: 'HS512' });

    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
  });

  it('treats a token whose subject is not a valid id as invalid (401, not 500)', async () => {
    const token = jwt.sign({ role: 'USER' }, process.env.JWT_SECRET!, { subject: 'not-an-id', algorithm: 'HS256' });

    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_TOKEN');
  });
});

describe('malformed request bodies', () => {
  it('answers an unsupported content encoding with 415 instead of a 500', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .set('Content-Encoding', 'x-unknown')
      .send('{"email":"a@b.co","password":"x"}');

    expect(response.status).toBe(415);
    expect(response.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });
});
