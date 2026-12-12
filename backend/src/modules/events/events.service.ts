import { ConflictError, NotFoundError } from '../../shared/errors';
import { assertValidId, isDuplicateKeyError } from '../../shared/mongo';
import { paiseToRupees, rupeesToPaise } from '../../shared/money';
import { BookingModel } from '../bookings/booking.model';
import { EventModel, type Category, type Event, type EventDocument } from './event.model';
import type { QueryFilter } from 'mongoose';
import mongoose from 'mongoose';
import { MAX_SEATS, type CreateEventBody, type SearchEventsQuery, type UpdateEventBody } from './events.schemas';

export interface EventDto {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export function toEventDto(event: EventDocument): EventDto {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    ticketPrice: paiseToRupees(event.ticketPricePaise),
    seatsAvailable: event.seatsAvailable,
  };
}

function duplicateCodeError(code: string): ConflictError {
  return new ConflictError('DUPLICATE_EVENT_CODE', `An event with code ${code} already exists`);
}

export function eventNotFoundError(): NotFoundError {
  return new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
}

/** Loads an event or throws 404 (also for malformed ids). */
export async function findEventOrThrow(id: string): Promise<EventDocument> {
  assertValidId(id, eventNotFoundError);
  const event = await EventModel.findById(id);
  if (!event) throw eventNotFoundError();
  return event;
}

async function saveRejectingDuplicateCode(event: EventDocument): Promise<EventDto> {
  try {
    await event.save();
    return toEventDto(event);
  } catch (error) {
    if (isDuplicateKeyError(error)) throw duplicateCodeError(event.code);
    throw error;
  }
}

export async function createEvent(input: CreateEventBody): Promise<EventDto> {
  const { ticketPrice, ...rest } = input;

  if (await EventModel.exists({ code: input.code })) {
    throw duplicateCodeError(input.code);
  }

  // The unique index is the final guard if two admins save the same code at once.
  return saveRejectingDuplicateCode(
    new EventModel({ ...rest, ticketPricePaise: rupeesToPaise(ticketPrice) }),
  );
}

export async function updateEvent(id: string, input: UpdateEventBody): Promise<EventDto> {
  const event = await findEventOrThrow(id);
  const { ticketPrice, ...rest } = input;

  if (input.code && (await EventModel.exists({ code: input.code, _id: { $ne: event._id } }))) {
    throw duplicateCodeError(input.code);
  }

  event.set(rest);
  if (ticketPrice !== undefined) event.ticketPricePaise = rupeesToPaise(ticketPrice);
  return saveRejectingDuplicateCode(event);
}

/**
 * Atomic conditional $inc: safe while bookings happen at the same time,
 * and the total can never go past MAX_SEATS.
 */
export async function addSeats(id: string, seats: number): Promise<EventDto> {
  assertValidId(id, eventNotFoundError);
  const event = await EventModel.findOneAndUpdate(
    { _id: id, seatsAvailable: { $lte: MAX_SEATS - seats } },
    { $inc: { seatsAvailable: seats } },
    { returnDocument: 'after' },
  );
  if (event) return toEventDto(event);

  if (!(await EventModel.exists({ _id: id }))) throw eventNotFoundError();
  throw new ConflictError('SEAT_LIMIT_REACHED', `An event can have at most ${MAX_SEATS.toLocaleString('en-IN')} seats`);
}

/**
 * Deleting an event with live bookings would silently wipe out what customers paid for,
 * so it is refused; admins must have those bookings cancelled first.
 */
export async function deleteEvent(id: string): Promise<void> {
  const event = await findEventOrThrow(id);

  // The check and the delete run in one transaction. A booking made at the same moment
  // writes to the same event document, so one of the two transactions is retried and the
  // check sees the new booking instead of orphaning it.
  await mongoose.connection.transaction(async (session) => {
    if (await BookingModel.exists({ event: event._id, status: 'CONFIRMED' }).session(session)) {
      throw new ConflictError(
        'EVENT_HAS_BOOKINGS',
        'This event has confirmed bookings and cannot be deleted',
      );
    }
    await EventModel.deleteOne({ _id: event._id }, { session });
  });
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsIgnoringCase(text: string): RegExp {
  return new RegExp(escapeRegex(text), 'i');
}

/**
 * Builds the Mongo filter for upcoming events matching every given criterion (AND).
 * Events that have already started are never returned.
 */
function buildUpcomingFilter(query: SearchEventsQuery, now: Date): QueryFilter<Event> {
  const startsAt: { $gt: Date; $gte?: Date; $lte?: Date } = { $gt: now };
  if (query.from) startsAt.$gte = query.from;
  if (query.to) startsAt.$lte = query.to;

  const filter: QueryFilter<Event> = { startsAt };
  if (query.name) filter.name = containsIgnoringCase(query.name);
  if (query.venue) filter.venue = containsIgnoringCase(query.venue);
  if (query.category) filter.category = query.category;

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.ticketPricePaise = {
      ...(query.minPrice !== undefined && { $gte: rupeesToPaise(query.minPrice) }),
      ...(query.maxPrice !== undefined && { $lte: rupeesToPaise(query.maxPrice) }),
    };
  }
  return filter;
}

export async function searchUpcomingEvents(query: SearchEventsQuery = {}): Promise<EventDto[]> {
  const events = await EventModel.find(buildUpcomingFilter(query, new Date())).sort({
    startsAt: 1,
    name: 1,
  });
  return events.map(toEventDto);
}
