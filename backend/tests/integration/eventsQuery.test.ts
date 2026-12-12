import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { daysFromNow, insertEvent } from '../helpers/events';
import { createUser, type TestUser } from '../helpers/factories';

const app = createApp();

let user: TestUser;

beforeEach(async () => {
  user = await createUser();
});

const names = (body: { events: Array<{ name: string }> }) => body.events.map((event) => event.name);

describe('GET /api/events', () => {
  it('lists only upcoming events, soonest first', async () => {
    await insertEvent({ name: 'Later', startsAt: daysFromNow(20) });
    await insertEvent({ name: 'Past', startsAt: daysFromNow(-2) });
    await insertEvent({ name: 'Sooner', startsAt: daysFromNow(3) });

    const response = await request(app).get('/api/events').set('Authorization', user.auth);

    expect(response.status).toBe(200);
    expect(names(response.body)).toEqual(['Sooner', 'Later']);
    expect(response.body.events[0]).toMatchObject({
      id: expect.any(String),
      code: expect.any(String),
      ticketPrice: 500,
      seatsAvailable: 50,
    });
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(401);
  });
});

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await insertEvent({
      name: 'Arijit Singh Live',
      venue: 'NSCI Dome, Mumbai',
      category: 'CONCERT',
      startsAt: daysFromNow(5),
      ticketPrice: 2500,
    });
    await insertEvent({
      name: 'React India Conf',
      venue: 'Goa Convention Centre',
      category: 'CONFERENCE',
      startsAt: daysFromNow(15),
      ticketPrice: 4000,
    });
    await insertEvent({
      name: 'IPL Final',
      venue: 'Narendra Modi Stadium, Ahmedabad',
      category: 'SPORTS',
      startsAt: daysFromNow(30),
      ticketPrice: 1200,
    });
    await insertEvent({
      name: 'Old Concert Live',
      venue: 'NSCI Dome, Mumbai',
      category: 'CONCERT',
      startsAt: daysFromNow(-3),
      ticketPrice: 1000,
    });
  });

  const search = (query: Record<string, string>) =>
    request(app).get('/api/events/search').query(query).set('Authorization', user.auth);

  it('finds events by partial name, ignoring case', async () => {
    const response = await search({ name: 'live' });

    expect(response.status).toBe(200);
    expect(names(response.body)).toEqual(['Arijit Singh Live']);
  });

  it('finds events by partial venue', async () => {
    const response = await search({ venue: 'ahmedabad' });

    expect(names(response.body)).toEqual(['IPL Final']);
  });

  it('filters by category, ignoring case', async () => {
    const response = await search({ category: 'conference' });

    expect(names(response.body)).toEqual(['React India Conf']);
  });

  it('filters by an inclusive date range', async () => {
    const response = await search({
      from: daysFromNow(4).toISOString(),
      to: daysFromNow(16).toISOString(),
    });

    expect(names(response.body)).toEqual(['Arijit Singh Live', 'React India Conf']);
  });

  it('filters by an inclusive price range in rupees', async () => {
    const response = await search({ minPrice: '1200', maxPrice: '2500' });

    expect(names(response.body)).toEqual(['Arijit Singh Live', 'IPL Final']);
  });

  it('combines filters with AND', async () => {
    const response = await search({ venue: 'mumbai', maxPrice: '3000', category: 'CONCERT' });

    expect(names(response.body)).toEqual(['Arijit Singh Live']);
  });

  it('never returns past events', async () => {
    const response = await search({ name: 'concert' });

    expect(names(response.body)).toEqual([]);
  });

  it('returns all upcoming events when no filters are given', async () => {
    const response = await search({});

    expect(names(response.body)).toEqual(['Arijit Singh Live', 'React India Conf', 'IPL Final']);
  });

  it('treats regex characters in the search text literally', async () => {
    const response = await search({ name: '(.*' });

    expect(response.status).toBe(200);
    expect(names(response.body)).toEqual([]);
  });

  it.each([
    ['minPrice above maxPrice', { minPrice: '500', maxPrice: '100' }],
    ['a negative price', { minPrice: '-1' }],
    ['a non-numeric price', { maxPrice: 'cheap' }],
    ['from after to', { from: daysFromNow(10).toISOString(), to: daysFromNow(1).toISOString() }],
    ['an invalid date', { from: 'tomorrow-ish' }],
    ['an unknown category', { category: 'PARTY' }],
  ])('rejects %s with 400', async (_case, query) => {
    const response = await search(query);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
