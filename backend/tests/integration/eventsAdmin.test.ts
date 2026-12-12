import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { EventModel } from '../../src/modules/events/event.model';
import { daysFromNow, insertEvent } from '../helpers/events';
import { createAdmin, createUser, type TestUser } from '../helpers/factories';

const app = createApp();
const UNKNOWN_ID = '64b7f0c2a1b2c3d4e5f60718';

let admin: TestUser;
let user: TestUser;

beforeEach(async () => {
  admin = await createAdmin();
  user = await createUser();
});

describe('PUT /api/events/:id', () => {
  it('lets an admin update some fields and returns the updated event', async () => {
    const event = await insertEvent({ code: 'JAZZ-1', name: 'Jazz Evening', ticketPrice: 800 });
    const newDate = daysFromNow(40).toISOString();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', admin.auth)
      .send({ name: 'Jazz Night', ticketPrice: 950.25, startsAt: newDate });

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({
      id: event.id,
      code: 'JAZZ-1',
      name: 'Jazz Night',
      ticketPrice: 950.25,
      startsAt: newDate,
    });
  });

  it('allows an event to keep its own code', async () => {
    const event = await insertEvent({ code: 'JAZZ-1' });

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', admin.auth)
      .send({ code: 'jazz-1', venue: 'Blue Frog, Mumbai' });

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({ code: 'JAZZ-1', venue: 'Blue Frog, Mumbai' });
  });

  it("rejects changing the code to another event's code with 409", async () => {
    await insertEvent({ code: 'TAKEN-1' });
    const event = await insertEvent({ code: 'MINE-1' });

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', admin.auth)
      .send({ code: 'taken-1' });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('DUPLICATE_EVENT_CODE');
    expect((await EventModel.findById(event.id))?.code).toBe('MINE-1');
  });

  it.each([
    ['an empty body', {}],
    ['an invalid price', { ticketPrice: -10 }],
    ['an unknown category', { category: 'PARTY' }],
    ['a past start date', { startsAt: daysFromNow(-1).toISOString() }],
  ])('rejects %s with 400', async (_case, body) => {
    const event = await insertEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', admin.auth)
      .send(body);

    expect(response.status).toBe(400);
  });

  it('returns 404 for an unknown or malformed id', async () => {
    for (const id of [UNKNOWN_ID, 'not-an-id']) {
      const response = await request(app)
        .put(`/api/events/${id}`)
        .set('Authorization', admin.auth)
        .send({ name: 'Anything' });

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
    }
  });

  it('returns 403 for a regular user', async () => {
    const event = await insertEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', user.auth)
      .send({ name: 'Hijacked' });

    expect(response.status).toBe(403);
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event and returns 204', async () => {
    const event = await insertEvent();

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', admin.auth);

    expect(response.status).toBe(204);
    expect(await EventModel.findById(event.id)).toBeNull();
  });

  it('refuses to delete an event that has confirmed bookings (409)', async () => {
    const event = await insertEvent({ seatsAvailable: 10 });
    await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', user.auth)
      .send({ tickets: 2 });

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', admin.auth);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_HAS_BOOKINGS');
    expect(await EventModel.findById(event.id)).not.toBeNull();
  });

  it('allows deleting an event whose bookings were all cancelled', async () => {
    const event = await insertEvent({ seatsAvailable: 10 });
    const booked = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', user.auth)
      .send({ tickets: 2 });
    await request(app)
      .post(`/api/bookings/${booked.body.booking.id}/cancel`)
      .set('Authorization', user.auth);

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', admin.auth);

    expect(response.status).toBe(204);
  });

  it('returns 404 for an unknown event', async () => {
    const response = await request(app)
      .delete(`/api/events/${UNKNOWN_ID}`)
      .set('Authorization', admin.auth);

    expect(response.status).toBe(404);
  });

  it('returns 403 for a regular user and keeps the event', async () => {
    const event = await insertEvent();

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', user.auth);

    expect(response.status).toBe(403);
    expect(await EventModel.findById(event.id)).not.toBeNull();
  });
});

describe('POST /api/events/:id/add-seats', () => {
  const addSeats = (id: string, body: unknown, auth = admin.auth) =>
    request(app).post(`/api/events/${id}/add-seats`).set('Authorization', auth).send(body as object);

  it('lets an admin add seats and returns the updated event', async () => {
    const event = await insertEvent({ seatsAvailable: 10 });

    const response = await addSeats(event.id, { seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({ id: event.id, seatsAvailable: 60 });
    expect((await EventModel.findById(event.id))!.seatsAvailable).toBe(60);
  });

  it('can reopen a sold-out event', async () => {
    const event = await insertEvent({ seatsAvailable: 0 });

    const response = await addSeats(event.id, { seats: 5 });

    expect(response.body.event.seatsAvailable).toBe(5);
  });

  it.each([
    ['zero seats', { seats: 0 }],
    ['negative seats', { seats: -3 }],
    ['fractional seats', { seats: 2.5 }],
    ['seats as a string', { seats: '10' }],
    ['a missing seat count', {}],
  ])('rejects %s with 400 and leaves seats unchanged', async (_case, body) => {
    const event = await insertEvent({ seatsAvailable: 10 });

    const response = await addSeats(event.id, body);

    expect(response.status).toBe(400);
    expect((await EventModel.findById(event.id))!.seatsAvailable).toBe(10);
  });

  it('returns 404 for an unknown event', async () => {
    const response = await addSeats(UNKNOWN_ID, { seats: 5 });

    expect(response.status).toBe(404);
  });

  it('returns 403 for a regular user', async () => {
    const event = await insertEvent({ seatsAvailable: 10 });

    const response = await addSeats(event.id, { seats: 5 }, user.auth);

    expect(response.status).toBe(403);
    expect((await EventModel.findById(event.id))!.seatsAvailable).toBe(10);
  });
});
