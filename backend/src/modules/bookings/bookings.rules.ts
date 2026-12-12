/**
 * Pure business rules for bookings: no database, no Express, no clock.
 * "now" is always passed in, which keeps every rule deterministic and easy to test.
 */

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export type BookingRejection = 'EVENT_ALREADY_STARTED' | 'SOLD_OUT' | 'NOT_ENOUGH_SEATS';

export type CancelRejection = 'NOT_BOOKING_OWNER' | 'ALREADY_CANCELLED' | 'EVENT_ALREADY_STARTED';

export function hasEventStarted(startsAt: Date, now: Date): boolean {
  return startsAt.getTime() <= now.getTime();
}

export function calculateTotalPaise(unitPricePaise: number, tickets: number): number {
  return unitPricePaise * tickets;
}

/** Why a booking of `tickets` seats can't be made right now, or null if it can. */
export function bookingRejection(
  event: { seatsAvailable: number; startsAt: Date },
  tickets: number,
  now: Date,
): BookingRejection | null {
  if (hasEventStarted(event.startsAt, now)) return 'EVENT_ALREADY_STARTED';
  if (event.seatsAvailable === 0) return 'SOLD_OUT';
  if (tickets > event.seatsAvailable) return 'NOT_ENOUGH_SEATS';
  return null;
}

/** Why `userId` can't cancel this booking right now, or null if they can. */
export function cancelRejection(
  booking: { ownerId: string; status: BookingStatus; eventStartsAt: Date },
  userId: string,
  now: Date,
): CancelRejection | null {
  // Ownership first: a stranger learns nothing about someone else's booking.
  if (booking.ownerId !== userId) return 'NOT_BOOKING_OWNER';
  if (booking.status === 'CANCELLED') return 'ALREADY_CANCELLED';
  if (hasEventStarted(booking.eventStartsAt, now)) return 'EVENT_ALREADY_STARTED';
  return null;
}
