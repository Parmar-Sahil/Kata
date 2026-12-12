import { z } from 'zod';
import { hasAtMostTwoDecimals } from '../../shared/money';
import { CATEGORIES } from './event.model';

export const MAX_TICKET_PRICE = 1_000_000;
export const MAX_SEATS = 1_000_000;

const requiredText = (label: string, max: number) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

export const eventCodeField = z
  .string({ error: 'Event code is required' })
  .trim()
  .min(1, 'Event code is required')
  .max(20, 'Event code must be at most 20 characters')
  .regex(/^[A-Za-z0-9-]+$/, 'Event code may only contain letters, numbers and dashes')
  .toUpperCase();

export const categoryField = z
  .string({ error: 'Category is required' })
  .trim()
  .toUpperCase()
  .pipe(z.enum(CATEGORIES, { error: `Category must be one of: ${CATEGORIES.join(', ')}` }));

// Only full ISO 8601 date-times (e.g. 2030-05-01T18:30:00Z), so "2030" or a bare number can't sneak in.
const startsAtField = z.iso
  .datetime({ offset: true, error: 'Start date must be a full ISO date and time, e.g. 2030-05-01T18:30:00Z' })
  .transform((value) => new Date(value))
  .refine((date) => date.getTime() > Date.now(), 'Start date must be in the future');

export const priceField = z
  .number({ error: 'Ticket price must be a number' })
  .min(0, 'Ticket price cannot be negative')
  .max(MAX_TICKET_PRICE, `Ticket price must be at most ${MAX_TICKET_PRICE}`)
  .refine(hasAtMostTwoDecimals, 'Ticket price can have at most 2 decimal places');

const seatsField = z
  .number({ error: 'Seats available must be a number' })
  .int('Seats available must be a whole number')
  .min(0, 'Seats available cannot be negative')
  .max(MAX_SEATS, `Seats available must be at most ${MAX_SEATS}`);

const eventFields = {
  code: eventCodeField,
  name: requiredText('Name', 120),
  venue: requiredText('Venue', 120),
  category: categoryField,
  startsAt: startsAtField,
  ticketPrice: priceField,
  seatsAvailable: seatsField,
};

export const createEventSchema = z.object(eventFields);

export type CreateEventBody = z.infer<typeof createEventSchema>;

// Same rules as create, but every field is optional (partial update).
export const updateEventSchema = z
  .object(eventFields)
  .partial()
  .refine((body) => Object.keys(body).length > 0, {
    message: 'Send at least one field to update',
  });

export type UpdateEventBody = z.infer<typeof updateEventSchema>;

export const addSeatsSchema = z.object({
  seats: z
    .number({ error: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(1, 'Add at least 1 seat')
    .max(MAX_SEATS, `You can add at most ${MAX_SEATS} seats at once`),
});

export type AddSeatsBody = z.infer<typeof addSeatsSchema>;

const optionalSearchText = z.string().trim().max(120).optional();
const optionalQueryPrice = z.coerce
  .number({ error: 'Price must be a number' })
  .min(0, 'Price cannot be negative')
  .optional();
const optionalQueryDate = z.coerce.date({ error: 'Date must be a valid date' }).optional();

export const searchEventsSchema = z
  .object({
    name: optionalSearchText,
    venue: optionalSearchText,
    category: categoryField.optional(),
    from: optionalQueryDate,
    to: optionalQueryDate,
    minPrice: optionalQueryPrice,
    maxPrice: optionalQueryPrice,
  })
  .refine(
    ({ minPrice, maxPrice }) => minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
    { path: ['minPrice'], message: 'minPrice cannot be greater than maxPrice' },
  )
  .refine(({ from, to }) => !from || !to || from <= to, {
    path: ['from'],
    message: 'from cannot be after to',
  });

export type SearchEventsQuery = z.infer<typeof searchEventsSchema>;
