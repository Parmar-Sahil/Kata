import { CalendarDays, MapPin, Ticket, TicketX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ApiError } from '../api/client';
import { bookingsApi } from '../api/endpoints';
import type { Booking } from '../api/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState, ErrorAlert, LoadingState } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { CATEGORY_STYLES } from '../utils/categories';
import { formatEventDate, formatPrice } from '../utils/format';

function StatusPill({ status }: { status: Booking['status'] }) {
  return status === 'CONFIRMED' ? (
    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
      Confirmed
    </span>
  ) : (
    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
      Cancelled
    </span>
  );
}

export default function MyBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toCancel, setToCancel] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    bookingsApi
      .mine()
      .then(({ bookings: mine }) => setBookings(mine))
      .catch(() => setLoadError('Could not load your bookings. Please refresh the page.'));
  }, []);

  function closeCancelDialog() {
    setToCancel(null);
    setCancelError(null);
  }

  async function confirmCancel() {
    if (!toCancel) return;
    setCancelling(true);
    setCancelError(null);
    try {
      const { booking: updated } = await bookingsApi.cancel(toCancel.id);
      setBookings((current) => current!.map((b) => (b.id === updated.id ? { ...b, ...updated } : b)));
      closeCancelDialog();
      showToast('Booking cancelled. Your seats have been released.');
    } catch (error) {
      setCancelError(error instanceof ApiError ? error.message : 'Could not cancel. Please try again.');
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My bookings</h1>
        <p className="mt-1 text-slate-500">Your tickets, newest first.</p>
      </div>

      {loadError && <ErrorAlert message={loadError} />}
      {!bookings && !loadError && <LoadingState label="Loading your bookings…" />}

      {bookings?.length === 0 && (
        <EmptyState icon={<Ticket />} title="No bookings yet">
          <p>When you book tickets they will show up here.</p>
          <Link to="/" className="btn-primary mt-5">
            Browse events
          </Link>
        </EmptyState>
      )}

      {bookings && bookings.length > 0 && (
        <ul className="space-y-3">
          {bookings.map((booking) => {
            const style = booking.event ? CATEGORY_STYLES[booking.event.category] : null;
            const Icon = style?.icon ?? Ticket;
            return (
              <li
                key={booking.id}
                className={`card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5 ${
                  booking.status === 'CANCELLED' ? 'opacity-70' : ''
                }`}
              >
                <div
                  className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white ${
                    style?.banner ?? 'from-slate-400 to-slate-500'
                  }`}
                >
                  <Icon size={24} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-base font-bold text-slate-900">
                      {booking.event?.name ?? 'Event removed'}
                    </h2>
                    <StatusPill status={booking.status} />
                  </div>
                  {booking.event && (
                    <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={14} /> {formatEventDate(booking.event.startsAt)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin size={14} /> {booking.event.venue}
                      </span>
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-6 sm:justify-end">
                  <div className="text-right">
                    <p className="text-xs text-slate-500">
                      {booking.tickets === 1 ? '1 ticket' : `${booking.tickets} tickets`}
                    </p>
                    <p className="text-lg font-extrabold text-slate-900">{formatPrice(booking.totalPrice)}</p>
                  </div>
                  {booking.canCancel && (
                    <button type="button" className="btn-secondary" onClick={() => setToCancel(booking)}>
                      <TicketX size={16} /> Cancel booking
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {toCancel && (
        <ConfirmDialog
          title="Cancel this booking?"
          confirmLabel="Yes, cancel"
          busy={cancelling}
          error={cancelError}
          onConfirm={confirmCancel}
          onClose={closeCancelDialog}
        >
          You are cancelling {toCancel.tickets === 1 ? '1 ticket' : `${toCancel.tickets} tickets`} for{' '}
          <strong>{toCancel.event?.name}</strong>. The seats will be released for others to book.
        </ConfirmDialog>
      )}
    </div>
  );
}
