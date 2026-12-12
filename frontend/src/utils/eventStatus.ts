import type { EventItem } from '../api/types';

export function hasStarted(event: Pick<EventItem, 'startsAt'>, now: Date = new Date()): boolean {
  return new Date(event.startsAt).getTime() <= now.getTime();
}

export function isSoldOut(event: Pick<EventItem, 'seatsAvailable'>): boolean {
  return event.seatsAvailable <= 0;
}

/**
 * Why the Book button should be disabled, as a short user-facing label,
 * or null when the event can be booked. Mirrors the backend rules.
 */
export function bookingBlockReason(event: EventItem, now: Date = new Date()): string | null {
  if (hasStarted(event, now)) return 'Event has started';
  if (isSoldOut(event)) return 'Sold out';
  return null;
}
