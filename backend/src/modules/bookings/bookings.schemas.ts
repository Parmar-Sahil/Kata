import { z } from 'zod';

/** Keeps one buyer from taking a whole event in a single request. */
export const MAX_TICKETS_PER_BOOKING = 10;

export const bookTicketsSchema = z.object({
  tickets: z
    .number({ error: 'Number of tickets must be a number' })
    .int('Number of tickets must be a whole number')
    .min(1, 'You must book at least 1 ticket')
    .max(MAX_TICKETS_PER_BOOKING, `You can book at most ${MAX_TICKETS_PER_BOOKING} tickets at a time`),
});

export type BookTicketsBody = z.infer<typeof bookTicketsSchema>;
