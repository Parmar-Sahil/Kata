import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { ApiError } from '../api/client';
import { eventsApi } from '../api/endpoints';
import type { Booking, EventItem } from '../api/types';
import { formatEventDate, formatPrice } from '../utils/format';
import { Modal } from './Modal';
import { ErrorAlert } from './ui';

interface BookDialogProps {
  event: EventItem;
  onBooked: (booking: Booking) => void;
  onClose: () => void;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

export function BookDialog({ event, onBooked, onClose }: BookDialogProps) {
  const maxTickets = event.seatsAvailable;
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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
      <div className="rounded-2xl bg-slate-50 p-4">
        <p className="font-semibold text-slate-900">{event.name}</p>
        <p className="mt-0.5 text-sm text-slate-500">
          {formatEventDate(event.startsAt)} · {event.venue}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between">
        <label htmlFor="tickets" className="text-sm font-medium text-slate-700">
          Number of tickets
          <span className="block text-xs font-normal text-slate-500">{maxTickets} available</span>
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-secondary h-10 w-10 p-0"
            aria-label="Remove a ticket"
            disabled={tickets <= 1}
            onClick={() => setTickets((n) => n - 1)}
          >
            <Minus size={16} />
          </button>
          <input
            id="tickets"
            type="number"
            min={1}
            max={maxTickets}
            step={1}
            value={tickets}
            onChange={(e) => setTickets(clamp(Math.floor(Number(e.target.value) || 1), 1, maxTickets))}
            className="input w-16 text-center font-semibold"
          />
          <button
            type="button"
            className="btn-secondary h-10 w-10 p-0"
            aria-label="Add a ticket"
            disabled={tickets >= maxTickets}
            onClick={() => setTickets((n) => n + 1)}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-dashed border-slate-200 pt-4">
        <span className="text-sm text-slate-500">
          {tickets} × {formatPrice(event.ticketPrice)}
        </span>
        <span data-testid="total" className="text-2xl font-extrabold text-slate-900">
          {formatPrice(total)}
        </span>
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
        <button type="button" className="btn-primary" onClick={confirm} disabled={submitting}>
          {submitting ? 'Booking…' : 'Confirm booking'}
        </button>
      </div>
    </Modal>
  );
}
