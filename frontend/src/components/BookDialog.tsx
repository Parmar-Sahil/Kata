import { Minus, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { ApiError } from '../api/client';
import { eventsApi } from '../api/endpoints';
import type { Booking, EventItem } from '../api/types';
import { formatEventDate, formatPrice } from '../utils/format';
import { LIMITS } from '../utils/limits';
import { Modal } from './Modal';
import { ErrorAlert } from './ui';

interface BookDialogProps {
  event: EventItem;
  onBooked: (booking: Booking) => void;
  onClose: () => void;
}

// Same cap as the API, so one buyer can't take a whole event in one order.
const MAX_TICKETS_PER_BOOKING = LIMITS.ticketsPerBooking;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export function BookDialog({ event, onBooked, onClose }: BookDialogProps) {
  const maxTickets = Math.min(event.seatsAvailable, MAX_TICKETS_PER_BOOKING);
  // The box may be empty while the user retypes (tidied to 1 on blur), but it never
  // holds more than the limit: bigger numbers snap to the max and say why.
  const [ticketsText, setTicketsText] = useState('1');
  const [limitHit, setLimitHit] = useState(false);
  const limitMessage =
    event.seatsAvailable < MAX_TICKETS_PER_BOOKING
      ? `Only ${event.seatsAvailable} ${event.seatsAvailable === 1 ? 'seat' : 'seats'} left`
      : `You can book at most ${MAX_TICKETS_PER_BOOKING} tickets at a time`;

  function typeTickets(raw: string) {
    if (raw === '') {
      setTicketsText('');
      setLimitHit(false);
      return;
    }
    if (!/^\d+$/.test(raw)) return; // digits only: no minus signs, decimals or exponents
    const count = Number(raw);
    setLimitHit(count > maxTickets);
    setTicketsText(String(Math.min(count, maxTickets)));
  }
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const typed = Number(ticketsText);
  const validCount = ticketsText.trim() !== '' && Number.isInteger(typed) && typed >= 1 && typed <= maxTickets;
  const tickets = validCount ? typed : clamp(Math.floor(typed) || 1, 1, maxTickets);
  const setTickets = (next: number) => {
    setLimitHit(false);
    setTicketsText(String(clamp(next, 1, maxTickets)));
  };

  const total = event.ticketPrice * tickets;

  async function confirm() {
    setError(null);
    setSubmitting(true);
    try {
      const { booking } = await eventsApi.book(event.id, tickets);
      onBooked(booking);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Booking failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title="Book tickets" onClose={onClose}>
      <div className="rounded-2xl bg-gradient-to-br from-brand-50 to-fuchsia-50 p-4 ring-1 ring-brand-100">
        <p className="font-semibold text-slate-900">{event.name}</p>
        <p className="mt-0.5 text-sm text-slate-500">
          {formatEventDate(event.startsAt)} · {event.venue}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between">
        <label htmlFor="tickets" className="text-sm font-medium text-slate-700">
          Number of tickets
          <span className="block text-xs font-normal text-slate-500">
            {event.seatsAvailable} available · max {MAX_TICKETS_PER_BOOKING} per booking
          </span>
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary h-11 w-11 rounded-full p-0 active:scale-90"
            aria-label="Remove a ticket"
            disabled={tickets <= 1}
            onClick={() => setTickets(tickets - 1)}
          >
            <Minus size={16} />
          </button>
          <input
            id="tickets"
            type="number"
            min={1}
            max={maxTickets}
            step={1}
            inputMode="numeric"
            value={ticketsText}
            onChange={(e) => typeTickets(e.target.value)}
            aria-describedby={limitHit ? 'tickets-limit' : undefined}
            onBlur={() => setTickets(tickets)}
            // Selected on focus, so typing a number replaces the count instead of appending to it.
            onFocus={(e) => e.target.select()}
            className="input w-16 text-center font-semibold"
          />
          <button
            type="button"
            className="btn-secondary h-11 w-11 rounded-full p-0 active:scale-90"
            aria-label="Add a ticket"
            disabled={tickets >= maxTickets}
            onClick={() => setTickets(tickets + 1)}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      {limitHit && (
        <p id="tickets-limit" role="status" className="mt-2 text-right text-xs font-medium text-amber-700">
          {limitMessage}
        </p>
      )}

      <div className="mt-5 flex items-center justify-between border-t border-dashed border-slate-200 pt-4">
        <span className="text-sm text-slate-500">
          {tickets} × {formatPrice(event.ticketPrice)}
        </span>
        {/* Re-keyed on change so the new total pops in; the text is always the exact value. */}
        <motion.span
          key={total}
          data-testid="total"
          initial={{ scale: 1.18, color: '#4f46e5' }}
          animate={{ scale: 1, color: '#0f172a' }}
          transition={{ type: 'spring', stiffness: 500, damping: 22 }}
          className="inline-block origin-right text-2xl font-extrabold tabular-nums"
        >
          {formatPrice(total)}
        </motion.span>
      </div>

      {error && (
        <div className="mt-4">
          <ErrorAlert message={error} />
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3">
        <button type="button" className="btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <motion.button
          type="button"
          className="btn-primary min-h-11 bg-gradient-to-r from-brand-600 to-fuchsia-600 hover:from-brand-700 hover:to-fuchsia-700"
          onClick={confirm}
          disabled={submitting || !validCount}
          whileTap={{ scale: 0.97 }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={submitting ? 'busy' : 'idle'}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.15 }}
            >
              {submitting ? 'Booking…' : 'Confirm booking'}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </div>
    </Modal>
  );
}
