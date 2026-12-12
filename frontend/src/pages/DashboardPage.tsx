import { CalendarSearch, Loader2, RotateCw, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '../api/client';
import { eventsApi } from '../api/endpoints';
import type { Booking, Category, EventItem, EventSearchFilters } from '../api/types';
import { BookDialog } from '../components/BookDialog';
import { CategoryChips } from '../components/CategoryChips';
import { EventCard } from '../components/EventCard';
import { EventGridSkeleton } from '../components/EventCardSkeleton';
import { hasActiveFilters, SearchFilters } from '../components/SearchFilters';
import { EmptyState, ErrorAlert } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fadeUp, stagger } from '../utils/motion';

type LoadState = 'loading' | 'ready' | 'error';

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [loadError, setLoadError] = useState('');
  const [filters, setFilters] = useState<EventSearchFilters>({});
  const [searchedWithFilters, setSearchedWithFilters] = useState(false);
  const [eventToBook, setEventToBook] = useState<EventItem | null>(null);

  const [refreshing, setRefreshing] = useState(false);
  // Each request gets a number; only the newest one may update the page, so a slow
  // older search can never replace the results of a newer one.
  const latestRequest = useRef(0);

  const load = useCallback(async (activeFilters: EventSearchFilters) => {
    const request = ++latestRequest.current;
    // Keep the current cards on screen while searching again; skeletons only on first load or after an error.
    setLoadState((state) => (state === 'ready' ? 'ready' : 'loading'));
    setRefreshing(true);
    const filtered = hasActiveFilters(activeFilters);
    try {
      const { events: found } = filtered
        ? await eventsApi.search(activeFilters)
        : await eventsApi.listUpcoming();
      if (request !== latestRequest.current) return;
      setEvents(found);
      setSearchedWithFilters(filtered);
      setLoadState('ready');
    } catch (error) {
      if (request !== latestRequest.current) return;
      setLoadError(
        error instanceof ApiError && error.status === 400
          ? error.message
          : 'Could not load events. Please try again.',
      );
      setLoadState('error');
    } finally {
      if (request === latestRequest.current) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load({});
  }, [load]);

  function handleBooked(booking: Booking) {
    const booked = eventToBook!;
    setEvents((current) =>
      current.map((event) =>
        event.id === booked.id ? { ...event, seatsAvailable: event.seatsAvailable - booking.tickets } : event,
      ),
    );
    setEventToBook(null);
    showToast(`Booked ${booking.tickets} ticket${booking.tickets === 1 ? '' : 's'} for ${booked.name}`);
  }

  function pickCategory(category: Category | '') {
    const next = { ...filters, category };
    setFilters(next);
    void load(next);
  }

  function clearFilters() {
    setFilters({});
    void load({});
  }

  return (
    <div className="space-y-8">
      <Hero firstName={user?.name.split(' ')[0] ?? 'there'} />

      <div className="space-y-4">
        <CategoryChips active={filters.category ?? ''} onPick={pickCategory} />
        <SearchFilters value={filters} onChange={setFilters} onSearch={(searchFilters) => void load(searchFilters)} onClear={clearFilters} />
      </div>

      <section aria-live="polite">
        {loadState === 'loading' && <EventGridSkeleton />}

        {loadState === 'error' && (
          <div className="space-y-3">
            <ErrorAlert message={loadError} />
            <button type="button" className="btn-secondary" onClick={() => void load(filters)}>
              <RotateCw size={16} /> Try again
            </button>
          </div>
        )}

        {loadState === 'ready' && (
          <>
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {searchedWithFilters ? 'Search results' : 'Upcoming events'}
              </h2>
              <p className="flex items-center gap-2 text-sm text-slate-500">
                {refreshing && (
                  <span className="inline-flex items-center gap-1.5 text-brand-600">
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" /> Searching…
                  </span>
                )}
                {!refreshing && `${events.length} event${events.length === 1 ? '' : 's'} found`}
              </p>
            </div>

            <div className={`transition-opacity duration-200 ${refreshing ? 'opacity-60' : 'opacity-100'}`} aria-busy={refreshing}>
            {events.length === 0 ? (
              <EmptyState icon={<CalendarSearch />} title="No events match your search">
                Try a different name, widen the dates or clear the filters.
              </EmptyState>
            ) : (
              <motion.div
                className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
                variants={stagger(0.06)}
                initial="hidden"
                animate="show"
              >
                {events.map((event) => (
                  <EventCard key={event.id} event={event} onBook={setEventToBook} />
                ))}
              </motion.div>
            )}
            </div>
          </>
        )}
      </section>

      <AnimatePresence>
        {eventToBook && (
          <BookDialog
            key={eventToBook.id}
            event={eventToBook}
            onBooked={handleBooked}
            onClose={() => setEventToBook(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function Hero({ firstName }: { firstName: string }) {
  return (
    <motion.section
      variants={stagger(0.08)}
      initial="hidden"
      animate="show"
      className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-brand-900 via-brand-700 to-fuchsia-700 px-6 py-8 text-white shadow-xl shadow-brand-900/20 sm:px-10 sm:py-9"
    >
      {/* Slow-drifting light orbs; MotionConfig turns them off for reduced-motion users. */}
      <motion.div
        aria-hidden
        className="absolute -top-24 -right-16 -z-10 h-72 w-72 rounded-full bg-fuchsia-400/30 blur-3xl"
        animate={{ x: [0, -30, 0], y: [0, 20, 0] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden
        className="absolute -bottom-28 -left-10 -z-10 h-72 w-72 rounded-full bg-orange-400/25 blur-3xl"
        animate={{ x: [0, 40, 0], y: [0, -16, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.p variants={fadeUp} className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-semibold backdrop-blur">
        <Sparkles size={14} aria-hidden /> Hi {firstName}
      </motion.p>
      <motion.h1 variants={fadeUp} className="mt-3 max-w-2xl text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">
        Find your next event
      </motion.h1>
      <motion.p variants={fadeUp} className="mt-3 max-w-xl text-base text-white/80 sm:text-lg">
        Concerts, conferences, sports and theatre, all in one place.
      </motion.p>
    </motion.section>
  );
}