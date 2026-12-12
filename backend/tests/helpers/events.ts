import { EventModel, type Category } from '../../src/modules/events/event.model';

const DAY_MS = 24 * 60 * 60 * 1000;

let eventCounter = 0;

export function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * DAY_MS);
}

/** A valid create-event request body; override any field per test. */
export function eventPayload(overrides: Record<string, unknown> = {}) {
  eventCounter += 1;
  return {
    code: `EVT-${eventCounter}`,
    name: `Sample Event ${eventCounter}`,
    venue: 'NSCI Dome, Mumbai',
    category: 'CONCERT',
    startsAt: daysFromNow(10).toISOString(),
    ticketPrice: 1499.5,
    seatsAvailable: 100,
    ...overrides,
  };
}

export interface InsertEventOptions {
  code?: string;
  name?: string;
  venue?: string;
  category?: Category;
  startsAt?: Date;
  ticketPrice?: number;
  seatsAvailable?: number;
}

/**
 * Writes an event straight to the database, bypassing API validation.
 * Needed for states the API refuses to create, such as events in the past.
 */
export async function insertEvent(options: InsertEventOptions = {}) {
  eventCounter += 1;
  const event = await EventModel.create({
    code: options.code ?? `DB-${eventCounter}`,
    name: options.name ?? `Stored Event ${eventCounter}`,
    venue: options.venue ?? 'Town Hall, Pune',
    category: options.category ?? 'CONFERENCE',
    startsAt: options.startsAt ?? daysFromNow(5),
    ticketPricePaise: Math.round((options.ticketPrice ?? 500) * 100),
    seatsAvailable: options.seatsAvailable ?? 50,
  });
  return event;
}
