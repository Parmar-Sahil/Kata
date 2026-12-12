import { describe, expect, it } from 'vitest';
import {
  bookingRejection,
  calculateTotalPaise,
  cancelRejection,
  hasEventStarted,
} from '../../src/modules/bookings/bookings.rules';

const now = new Date('2027-01-15T10:00:00.000Z');
const later = new Date('2027-01-20T18:00:00.000Z');
const earlier = new Date('2027-01-10T18:00:00.000Z');

describe('hasEventStarted', () => {
  it('is false before the start time', () => {
    expect(hasEventStarted(later, now)).toBe(false);
  });

  it('is true exactly at the start time', () => {
    expect(hasEventStarted(now, now)).toBe(true);
  });

  it('is true after the start time', () => {
    expect(hasEventStarted(earlier, now)).toBe(true);
  });
});

describe('calculateTotalPaise', () => {
  it('multiplies the unit price by the number of tickets', () => {
    expect(calculateTotalPaise(149_950, 3)).toBe(449_850);
  });

  it('is zero for free events', () => {
    expect(calculateTotalPaise(0, 4)).toBe(0);
  });
});

describe('bookingRejection', () => {
  const upcoming = { seatsAvailable: 10, startsAt: later };

  it('allows booking up to the seats available', () => {
    expect(bookingRejection(upcoming, 1, now)).toBeNull();
    expect(bookingRejection(upcoming, 10, now)).toBeNull();
  });

  it('rejects more tickets than seats available', () => {
    expect(bookingRejection(upcoming, 11, now)).toBe('NOT_ENOUGH_SEATS');
  });

  it('reports a sold-out event separately', () => {
    expect(bookingRejection({ ...upcoming, seatsAvailable: 0 }, 1, now)).toBe('SOLD_OUT');
  });

  it('rejects events that have already started, even with seats left', () => {
    expect(bookingRejection({ ...upcoming, startsAt: earlier }, 1, now)).toBe(
      'EVENT_ALREADY_STARTED',
    );
  });
});

describe('cancelRejection', () => {
  const booking = { ownerId: 'user-1', status: 'CONFIRMED' as const, eventStartsAt: later };

  it('allows the owner to cancel a confirmed booking before the event', () => {
    expect(cancelRejection(booking, 'user-1', now)).toBeNull();
  });

  it('rejects anyone who is not the owner', () => {
    expect(cancelRejection(booking, 'user-2', now)).toBe('NOT_BOOKING_OWNER');
  });

  it('rejects a booking that is already cancelled', () => {
    expect(cancelRejection({ ...booking, status: 'CANCELLED' }, 'user-1', now)).toBe(
      'ALREADY_CANCELLED',
    );
  });

  it('rejects cancelling once the event has started', () => {
    expect(cancelRejection({ ...booking, eventStartsAt: earlier }, 'user-1', now)).toBe(
      'EVENT_ALREADY_STARTED',
    );
  });

  it('checks ownership before revealing anything else about the booking', () => {
    const cancelledAndStarted = { ...booking, status: 'CANCELLED' as const, eventStartsAt: earlier };
    expect(cancelRejection(cancelledAndStarted, 'user-2', now)).toBe('NOT_BOOKING_OWNER');
  });
});
