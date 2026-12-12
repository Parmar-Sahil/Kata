import { describe, expect, it } from 'vitest';
import type { EventItem } from '../api/types';
import { bookingBlockReason, hasStarted, isSoldOut } from './eventStatus';

const now = new Date('2027-01-15T10:00:00.000Z');

const event = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 'e1',
  code: 'ROCK-1',
  name: 'Rock Night',
  venue: 'Mumbai',
  category: 'CONCERT',
  startsAt: '2027-01-20T18:00:00.000Z',
  ticketPrice: 999,
  seatsAvailable: 10,
  ...overrides,
});

describe('hasStarted', () => {
  it('is false for a future event', () => {
    expect(hasStarted(event(), now)).toBe(false);
  });

  it('is true at or after the start time', () => {
    expect(hasStarted(event({ startsAt: now.toISOString() }), now)).toBe(true);
    expect(hasStarted(event({ startsAt: '2027-01-10T00:00:00.000Z' }), now)).toBe(true);
  });
});

describe('isSoldOut', () => {
  it('is true only when no seats are left', () => {
    expect(isSoldOut(event({ seatsAvailable: 0 }))).toBe(true);
    expect(isSoldOut(event({ seatsAvailable: 1 }))).toBe(false);
  });
});

describe('bookingBlockReason', () => {
  it('is null when the event can be booked', () => {
    expect(bookingBlockReason(event(), now)).toBeNull();
  });

  it('explains a sold-out event', () => {
    expect(bookingBlockReason(event({ seatsAvailable: 0 }), now)).toBe('Sold out');
  });

  it('explains an event that has started, even if seats are left', () => {
    expect(bookingBlockReason(event({ startsAt: '2027-01-01T00:00:00.000Z' }), now)).toBe(
      'Event has started',
    );
  });
});
