import { CalendarDays, MapPin, Ticket, TicketX } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { ApiError } from '../api/client';
import { bookingsApi } from '../api/endpoints';
import type { Booking } from '../api/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState, ErrorAlert } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { CATEGORY_STYLES } from '../utils/categories';
import { formatEventDate, formatPrice } from '../utils/format';
import { quickExit, softSpring, spring } from '../utils/motion';

type Tab = 'ALL' | 'UPCOMING' | 'PAST' | 'CANCELLED';

const TABS: { id: Tab; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'UPCOMING', label: 'Upcoming' },
  { id: 'PAST', label: 'Past' },
  { id: 'CANCELLED', label: 'Cancelled' },
];

/** Which tab a booking belongs to (besides "All"). */
function bucketOf(booking: Booking, now = Date.now()): Exclude<Tab, 'ALL'> {
  if (booking.status === 'CANCELLED') return 'CANCELLED';
  const startsAt = booking.event ? new Date(booking.event.startsAt).getTime() : 0;
  return startsAt > now ? 'UPCOMING' : 'PAST';
}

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
  const [tab, setTab] = useState<Tab>('ALL');

  /** WAI-ARIA tabs: Left/Right (wrapping), Home and End move the selection and the focus. */
  function moveTabWithArrows(event: KeyboardEvent<HTMLButtonElement>) {
    const index = TABS.findIndex(({ id }) => id === tab);
    const target =
      event.key === 'ArrowRight'
        ? (index + 1) % TABS.length
        : event.key === 'ArrowLeft'
          ? (index - 1 + TABS.length) % TABS.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? TABS.length - 1
              : null;
    if (target === null) return;
    event.preventDefault();
    const next = TABS[target].id;
    setTab(next);
    document.getElementById(`bookings-tab-${next}`)?.focus();
  }
  const [toCancel, setToCancel] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    bookingsApi
      .mine()
      .then(({ bookings: mine }) => setBookings(mine))
      .catch(() => setLoadError('Could not load your bookings. Please refresh the page.'));
  }, []);

  const counts = useMemo(() => {
    const result: Record<Tab, number> = { ALL: 0, UPCOMING: 0, PAST: 0, CANCELLED: 0 };
    for (const booking of bookings ?? []) {
      result.ALL += 1;
      result[bucketOf(booking)] += 1;
    }
    return result;
  }, [bookings]);

  const visible = (bookings ?? []).filter((booking) => tab === 'ALL' || bucketOf(booking) === tab);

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
      {!bookings && !loadError && <BookingsSkeleton />}

      {bookings?.length === 0 && (
        <EmptyState icon={<Ticket />} title="No bookings yet">
          <p>When you book tickets they will show up here.</p>
          <Link to="/" className="btn-primary mt-5">
            Browse events
          </Link>
        </EmptyState>
      )}

      {bookings && bookings.length > 0 && (
        <>
          <div role="tablist" aria-label="Filter bookings" className="no-scrollbar flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200">
            {TABS.map(({ id, label }) => {
              const selected = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  id={`bookings-tab-${id}`}
                  role="tab"
                  aria-selected={selected}
                  aria-controls="bookings-panel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setTab(id)}
                  onKeyDown={moveTabWithArrows}
                  className={`relative inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 px-4 text-sm font-semibold transition-colors ${
                    selected ? 'text-brand-700' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {label}
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                      selected ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {counts[id]}
                  </span>
                  {selected && (
                    <motion.span layoutId="bookings-tab" className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-brand-600" transition={spring} />
                  )}
                </button>
              );
            })}
          </div>

          <div id="bookings-panel" role="tabpanel" aria-labelledby={`bookings-tab-${tab}`}>
            {visible.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">No bookings in this tab.</p>
            ) : (
              <ul className="space-y-3">
                <AnimatePresence initial={false} mode="popLayout">
                  {visible.map((booking, index) => (
                    <BookingRow key={booking.id} booking={booking} index={index} onCancel={setToCancel} />
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </div>
        </>
      )}

      <AnimatePresence>
        {toCancel && (
          <ConfirmDialog
            key={toCancel.id}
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
      </AnimatePresence>
    </div>
  );
}

function BookingRow({ booking, index, onCancel }: { booking: Booking; index: number; onCancel: (b: Booking) => void }) {
  const style = booking.event ? CATEGORY_STYLES[booking.event.category] : null;
  const Icon = style?.icon ?? Ticket;
  const isCancelled = booking.status === 'CANCELLED';

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0, transition: { ...softSpring, delay: Math.min(index, 6) * 0.04 } }}
      exit={{ opacity: 0, scale: 0.97, transition: quickExit }}
      className={`card relative flex flex-col overflow-hidden sm:flex-row ${isCancelled ? 'opacity-70' : ''}`}
    >
      {/* Ticket body */}
      <div className="flex min-w-0 flex-1 items-center gap-4 p-4 sm:p-5">
        <div
          className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-sm ${
            style?.banner ?? 'from-slate-400 to-slate-500'
          } ${isCancelled ? 'grayscale' : ''}`}
        >
          <Icon size={24} aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className={`truncate text-base font-bold text-slate-900 ${isCancelled ? 'line-through decoration-slate-400' : ''}`}>
              {booking.event?.name ?? 'Event removed'}
            </h2>
            <StatusPill status={booking.status} />
          </div>
          {booking.event && (
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={14} aria-hidden /> {formatEventDate(booking.event.startsAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={14} aria-hidden /> {booking.event.venue}
              </span>
            </p>
          )}
        </div>
      </div>

      {/* Perforated stub, like a paper ticket */}
      <div className="relative flex items-center justify-between gap-6 border-t-2 border-dashed border-slate-200 bg-slate-50/60 p-4 sm:w-80 sm:justify-end sm:border-t-0 sm:border-l-2 sm:p-5">
        <span aria-hidden className="absolute -top-3 -left-3 h-6 w-6 rounded-full bg-slate-100 shadow-inner" />
        <span aria-hidden className="absolute -top-3 -right-3 h-6 w-6 rounded-full bg-slate-100 shadow-inner sm:top-auto sm:-bottom-3 sm:-left-3 sm:right-auto" />
        <div className="text-right">
          <p className="text-xs text-slate-500">{booking.tickets === 1 ? '1 ticket' : `${booking.tickets} tickets`}</p>
          <p className="text-lg font-extrabold text-slate-900 tabular-nums">{formatPrice(booking.totalPrice)}</p>
        </div>
        {booking.canCancel && (
          <button type="button" className="btn-secondary min-h-11 whitespace-nowrap hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700" onClick={() => onCancel(booking)}>
            <TicketX size={16} aria-hidden /> Cancel booking
          </button>
        )}
      </div>
    </motion.li>
  );
}

function BookingsSkeleton() {
  return (
    <div role="status" aria-label="Loading your bookings…" className="space-y-3">
      {[0, 1, 2].map((key) => (
        <div key={key} aria-hidden className="card flex items-center gap-4 p-5">
          <div className="h-14 w-14 animate-pulse rounded-2xl bg-slate-200" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 animate-pulse rounded bg-slate-200" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="h-10 w-28 animate-pulse rounded-xl bg-slate-100" />
        </div>
      ))}
    </div>
  );
}