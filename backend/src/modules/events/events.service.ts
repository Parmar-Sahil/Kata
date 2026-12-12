import { ConflictError } from '../../shared/errors';
import { isDuplicateKeyError } from '../../shared/mongo';
import { paiseToRupees, rupeesToPaise } from '../../shared/money';
import { EventModel, type Category, type Event, type EventDocument } from './event.model';
import type { QueryFilter } from 'mongoose';
import type { CreateEventBody, SearchEventsQuery } from './events.schemas';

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

export async function createEvent(input: CreateEventBody): Promise<EventDto> {
  const { ticketPrice, ...rest } = input;

  if (await EventModel.exists({ code: input.code })) {
    throw duplicateCodeError(input.code);
  }

  try {
    const event = await EventModel.create({ ...rest, ticketPricePaise: rupeesToPaise(ticketPrice) });
    return toEventDto(event);
  } catch (error) {
    // The unique index is the final guard if two admins create the same code at once.
    if (isDuplicateKeyError(error)) throw duplicateCodeError(input.code);
    throw error;
  }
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
