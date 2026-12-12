import { ConflictError } from '../../shared/errors';
import { isDuplicateKeyError } from '../../shared/mongo';
import { paiseToRupees, rupeesToPaise } from '../../shared/money';
import { EventModel, type Category, type EventDocument } from './event.model';
import type { CreateEventBody } from './events.schemas';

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
