import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { BookingModel } from '../../src/modules/bookings/booking.model';
import { EventModel } from '../../src/modules/events/event.model';
import { daysFromNow, insertEvent } from '../helpers/events';
import { createAdmin, createUser, type TestUser } from '../helpers/factories';

const app = createApp();
const UNKNOWN_ID = '64b7f0c2a1b2c3d4e5f60718';

let user: TestUser;

beforeEach(async () => {
  user = await createUser();
});

const book = (eventId: string, body: unknown, auth = user.auth) =>
  request(app).post(`/api/events/${eventId}/book`).set('Authorization', auth).send(body as object);

const seatsLeft = async (eventId: string) => (await EventModel.findById(eventId))!.seatsAvailable;

describe('POST /api/events/:id/book', () => {
  it('books tickets, reduces seats by that amount and stores the booking', async () => {
    const event = await insertEvent({ ticketPrice: 1499.5, seatsAvailable: 10 });

    const response = await book(event.id, { tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body.booking).toMatchObject({
      id: expect.any(String),
      tickets: 2,
      unitPrice: 1499.5,
      totalPrice: 2999,
      status: 'CONFIRMED',
      bookedAt: expect.any(String),
      event: { id: event.id, name: event.name },
    });
    expect(await seatsLeft(event.id)).toBe(8);

    const stored = await BookingModel.findById(response.body.booking.id);
    expect(stored).toMatchObject({ tickets: 2, totalPricePaise: 299_900, status: 'CONFIRMED' });
    expect(stored!.user.toString()).toBe(user.id);
    expect(stored!.event.toString()).toBe(event.id);
  });

  it('can book every remaining seat', async () => {
    const event = await insertEvent({ seatsAvailable: 3 });

    const response = await book(event.id, { tickets: 3 });

    expect(response.status).toBe(201);
    expect(await seatsLeft(event.id)).toBe(0);
  });

  it('keeps the price paid even if the admin changes the ticket price later', async () => {
    const admin = await createAdmin();
    const event = await insertEvent({ ticketPrice: 500, seatsAvailable: 10 });
    const booked = await book(event.id, { tickets: 2 });

    await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', admin.auth)
      .send({ ticketPrice: 900 });

    const stored = await BookingModel.findById(booked.body.booking.id);
    expect(stored!.totalPricePaise).toBe(100_000);
  });

  it.each([
    ['zero tickets', { tickets: 0 }],
    ['negative tickets', { tickets: -1 }],
    ['fractional tickets', { tickets: 1.5 }],
    ['tickets as a string', { tickets: '2' }],
    ['a missing ticket count', {}],
  ])('rejects %s with 400 and leaves seats unchanged', async (_case, body) => {
    const event = await insertEvent({ seatsAvailable: 10 });

    const response = await book(event.id, body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(await seatsLeft(event.id)).toBe(10);
    expect(await BookingModel.countDocuments()).toBe(0);
  });

  it('rejects more tickets than seats available with 409 and leaves seats unchanged', async () => {
    const event = await insertEvent({ seatsAvailable: 3 });

    const response = await book(event.id, { tickets: 4 });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('NOT_ENOUGH_SEATS');
    expect(response.body.error.message).toContain('3');
    expect(await seatsLeft(event.id)).toBe(3);
    expect(await BookingModel.countDocuments()).toBe(0);
  });

  it('rejects booking a sold-out event with 409', async () => {
    const event = await insertEvent({ seatsAvailable: 0 });

    const response = await book(event.id, { tickets: 1 });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('SOLD_OUT');
  });

  it('rejects booking an event that has already started with 409', async () => {
    const event = await insertEvent({ startsAt: daysFromNow(-1), seatsAvailable: 50 });

    const response = await book(event.id, { tickets: 1 });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_ALREADY_STARTED');
    expect(await seatsLeft(event.id)).toBe(50);
  });

  it('returns 404 for an unknown or malformed event id', async () => {
    for (const id of [UNKNOWN_ID, 'nope']) {
      const response = await book(id, { tickets: 1 });

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
    }
  });

  it('returns 401 without a token', async () => {
    const event = await insertEvent();

    const response = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

    expect(response.status).toBe(401);
  });

  it('never oversells when many users race for the last seats', async () => {
    const event = await insertEvent({ seatsAvailable: 3 });
    const buyers = await Promise.all(Array.from({ length: 8 }, () => createUser()));

    const responses = await Promise.all(buyers.map((buyer) => book(event.id, { tickets: 1 }, buyer.auth)));

    const statuses = responses.map((response) => response.status).sort();
    expect(statuses.filter((status) => status === 201)).toHaveLength(3);
    expect(statuses.filter((status) => status === 409)).toHaveLength(5);
    expect(await seatsLeft(event.id)).toBe(0);
    expect(await BookingModel.countDocuments({ event: event._id })).toBe(3);
  });
});
