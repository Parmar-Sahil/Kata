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

export async function createEvent(input: CreateEventBody): Promise<EventDto> {
  const { ticketPrice, ...rest } = input;
  const event = await EventModel.create({ ...rest, ticketPricePaise: rupeesToPaise(ticketPrice) });
  return toEventDto(event);
}
