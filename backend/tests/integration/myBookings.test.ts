import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { BookingModel } from '../../src/modules/bookings/booking.model';
import { EventModel } from '../../src/modules/events/event.model';
import { daysFromNow, insertEvent } from '../helpers/events';
import { createUser, type TestUser } from '../helpers/factories';

const app = createApp();
const UNKNOWN_ID = '64b7f0c2a1b2c3d4e5f60718';

let asha: TestUser;
let ravi: TestUser;

beforeEach(async () => {
  asha = await createUser();
  ravi = await createUser();
});

async function bookAs(buyer: TestUser, eventId: string, tickets: number) {
  const response = await request(app)
    .post(`/api/events/${eventId}/book`)
    .set('Authorization', buyer.auth)
    .send({ tickets });
  expect(response.status).toBe(201);
  return response.body.booking as { id: string };
}

const cancel = (bookingId: string, buyer: TestUser) =>
  request(app).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', buyer.auth);

const seatsLeft = async (eventId: string) => (await EventModel.findById(eventId))!.seatsAvailable;

/** Moves an event's start time into the past, as if time had passed since booking. */
const startEventNow = (eventId: string) =>
  EventModel.updateOne({ _id: eventId }, { startsAt: daysFromNow(-0.01) });

describe('GET /api/bookings/me', () => {
  it("returns only the logged-in user's bookings, newest first, with event details", async () => {
    const concert = await insertEvent({ name: 'Concert', venue: 'Mumbai' });
    const play = await insertEvent({ name: 'Play' });
    await bookAs(asha, concert.id, 2);
    await bookAs(ravi, concert.id, 1);
    await bookAs(asha, play.id, 1);

    const response = await request(app).get('/api/bookings/me').set('Authorization', asha.auth);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(2);
    expect(response.body.bookings.map((b: { event: { name: string } }) => b.event.name)).toEqual([
      'Play',
      'Concert',
    ]);
    expect(response.body.bookings[1]).toMatchObject({
      tickets: 2,
      status: 'CONFIRMED',
      canCancel: true,
      event: { id: concert.id, name: 'Concert', venue: 'Mumbai' },
    });
  });

  it('marks bookings for events that have started as not cancellable', async () => {
    const event = await insertEvent();
    await bookAs(asha, event.id, 1);
    await startEventNow(event.id);

    const response = await request(app).get('/api/bookings/me').set('Authorization', asha.auth);

    expect(response.body.bookings[0].canCancel).toBe(false);
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).get('/api/bookings/me');

    expect(response.status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('lets the owner cancel: status becomes CANCELLED and seats are returned', async () => {
    const event = await insertEvent({ seatsAvailable: 10 });
    const booking = await bookAs(asha, event.id, 3);
    expect(await seatsLeft(event.id)).toBe(7);

    const response = await cancel(booking.id, asha);

    expect(response.status).toBe(200);
    expect(response.body.booking).toMatchObject({
      id: booking.id,
      status: 'CANCELLED',
      cancelledAt: expect.any(String),
      canCancel: false,
    });
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it("returns 403 when someone else tries to cancel, and changes nothing", async () => {
    const event = await insertEvent({ seatsAvailable: 10 });
    const booking = await bookAs(asha, event.id, 2);

    const response = await cancel(booking.id, ravi);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('NOT_BOOKING_OWNER');
    expect((await BookingModel.findById(booking.id))!.status).toBe('CONFIRMED');
    expect(await seatsLeft(event.id)).toBe(8);
  });

  it('cannot cancel the same booking twice, and seats are only returned once', async () => {
    const event = await insertEvent({ seatsAvailable: 10 });
    const booking = await bookAs(asha, event.id, 2);
    await cancel(booking.id, asha);

    const response = await cancel(booking.id, asha);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('ALREADY_CANCELLED');
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it('returns seats only once even if two cancel requests race', async () => {
    const event = await insertEvent({ seatsAvailable: 10 });
    const booking = await bookAs(asha, event.id, 4);

    const responses = await Promise.all([cancel(booking.id, asha), cancel(booking.id, asha)]);

    expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await seatsLeft(event.id)).toBe(10);
  });

  it('cannot cancel once the event has started', async () => {
    const event = await insertEvent({ seatsAvailable: 10 });
    const booking = await bookAs(asha, event.id, 2);
    await startEventNow(event.id);

    const response = await cancel(booking.id, asha);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_ALREADY_STARTED');
    expect((await BookingModel.findById(booking.id))!.status).toBe('CONFIRMED');
    expect(await seatsLeft(event.id)).toBe(8);
  });

  it('returns 404 for an unknown or malformed booking id', async () => {
    for (const id of [UNKNOWN_ID, 'bad-id']) {
      const response = await cancel(id, asha);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('BOOKING_NOT_FOUND');
    }
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).post(`/api/bookings/${UNKNOWN_ID}/cancel`);

    expect(response.status).toBe(401);
  });
});
