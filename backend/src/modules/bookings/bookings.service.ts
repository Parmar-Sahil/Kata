import mongoose, { type ClientSession } from 'mongoose';
import { ConflictError } from '../../shared/errors';
import { assertValidId } from '../../shared/mongo';
import { paiseToRupees } from '../../shared/money';
import { EventModel, type Category, type EventDocument } from '../events/event.model';
import { eventNotFoundError } from '../events/events.service';
import { BookingModel, type BookingDocument } from './booking.model';
import {
  bookingRejection,
  calculateTotalPaise,
  cancelRejection,
  type BookingRejection,
  type BookingStatus,
} from './bookings.rules';

export interface BookingEventSummary {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
}

export interface BookingDto {
  id: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  /** null only if the event was deleted after this booking was cancelled */
  event: BookingEventSummary | null;
  canCancel: boolean;
}

function toEventSummary(event: EventDocument): BookingEventSummary {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
  };
}

export function toBookingDto(
  booking: BookingDocument,
  event: EventDocument | null,
  now: Date = new Date(),
): BookingDto {
  const canCancel =
    event !== null &&
    cancelRejection(
      { ownerId: booking.user.toString(), status: booking.status, eventStartsAt: event.startsAt },
      booking.user.toString(),
      now,
    ) === null;

  return {
    id: booking.id,
    tickets: booking.tickets,
    unitPrice: paiseToRupees(booking.unitPricePaise),
    totalPrice: paiseToRupees(booking.totalPricePaise),
    status: booking.status,
    bookedAt: booking.bookedAt.toISOString(),
    cancelledAt: booking.cancelledAt ? booking.cancelledAt.toISOString() : null,
    event: event ? toEventSummary(event) : null,
    canCancel,
  };
}

const BOOKING_REJECTION_MESSAGES: Record<BookingRejection, (seatsLeft: number) => string> = {
  EVENT_ALREADY_STARTED: () => 'This event has already started and can no longer be booked',
  SOLD_OUT: () => 'This event is sold out',
  NOT_ENOUGH_SEATS: (seatsLeft) =>
    `Only ${seatsLeft} seat${seatsLeft === 1 ? '' : 's'} left for this event`,
};

/** Called after the atomic update matched nothing: work out exactly why. */
async function explainFailedBooking(
  eventId: string,
  tickets: number,
  now: Date,
  session: ClientSession,
): Promise<never> {
  const event = await EventModel.findById(eventId).session(session);
  if (!event) throw eventNotFoundError();

  const reason = bookingRejection(event, tickets, now) ?? 'NOT_ENOUGH_SEATS';
  throw new ConflictError(reason, BOOKING_REJECTION_MESSAGES[reason](event.seatsAvailable));
}

/**
 * Books tickets without ever overselling.
 *
 * Instead of "read seats, check, then write" (two buyers could both pass the check),
 * a single conditional update only decrements seats if enough are left and the event
 * hasn't started. That update and the booking insert run in one transaction, so a
 * booking never exists without its seats being taken, and vice versa.
 */
export async function bookTickets(
  userId: string,
  eventId: string,
  tickets: number,
): Promise<BookingDto> {
  assertValidId(eventId, eventNotFoundError);
  const now = new Date();

  return mongoose.connection.transaction(async (session) => {
    const event = await EventModel.findOneAndUpdate(
      { _id: eventId, seatsAvailable: { $gte: tickets }, startsAt: { $gt: now } },
      { $inc: { seatsAvailable: -tickets } },
      { new: true, session },
    );
    if (!event) return explainFailedBooking(eventId, tickets, now, session);

    const [booking] = await BookingModel.create(
      [
        {
          user: userId,
          event: event._id,
          tickets,
          unitPricePaise: event.ticketPricePaise,
          totalPricePaise: calculateTotalPaise(event.ticketPricePaise, tickets),
          status: 'CONFIRMED',
          bookedAt: now,
        },
      ],
      { session },
    );
    return toBookingDto(booking!, event, now);
  });
}
