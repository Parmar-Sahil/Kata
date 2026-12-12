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
