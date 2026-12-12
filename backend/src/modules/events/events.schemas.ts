import { z } from 'zod';
import { CATEGORIES } from './event.model';

export const createEventSchema = z.object({
  code: z.string().trim().toUpperCase(),
  name: z.string().trim(),
  venue: z.string().trim(),
  category: z.enum(CATEGORIES),
  startsAt: z.coerce.date(),
  ticketPrice: z.number(),
  seatsAvailable: z.number(),
});

export type CreateEventBody = z.infer<typeof createEventSchema>;
