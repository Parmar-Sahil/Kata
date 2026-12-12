import type { Booking, EventItem } from '../api/types';

const DAY_MS = 24 * 60 * 60 * 1000;
export const inDays = (days: number) => new Date(Date.now() + days * DAY_MS).toISOString();

export function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 'evt-1',
    code: 'ROCK-1',
    name: 'Rock Night',
    venue: 'NSCI Dome, Mumbai',
    category: 'CONCERT',
    startsAt: inDays(5),
    ticketPrice: 1499.5,
    seatsAvailable: 40,
    ...overrides,
  };
}

export function makeBooking(overrides: Partial<Booking> = {}): Booking {
  const event = makeEvent();
  return {
    id: 'bk-1',
    tickets: 2,
    unitPrice: event.ticketPrice,
    totalPrice: event.ticketPrice * 2,
    status: 'CONFIRMED',
    bookedAt: inDays(-1),
    cancelledAt: null,
    canCancel: true,
    event: {
      id: event.id,
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: event.startsAt,
    },
    ...overrides,
  };
}
