import { CalendarSearch, RotateCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import { eventsApi } from '../api/endpoints';
import type { Booking, EventItem, EventSearchFilters } from '../api/types';
import { BookDialog } from '../components/BookDialog';
import { EventCard } from '../components/EventCard';
import { hasActiveFilters, SearchFilters } from '../components/SearchFilters';
import { EmptyState, ErrorAlert, LoadingState } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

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

  const load = useCallback(async (activeFilters: EventSearchFilters) => {
    setLoadState('loading');
    const filtered = hasActiveFilters(activeFilters);
    try {
      const { events: found } = filtered
        ? await eventsApi.search(activeFilters)
        : await eventsApi.listUpcoming();
      setEvents(found);
      setSearchedWithFilters(filtered);
      setLoadState('ready');
    } catch (error) {
      setLoadError(
        error instanceof ApiError && error.status === 400
          ? error.message
          : 'Could not load events. Please try again.',
      );
      setLoadState('error');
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

  function clearFilters() {
    setFilters({});
    void load({});
  }

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm font-semibold text-brand-600">Hi {user?.name.split(' ')[0] ?? 'there'} 👋</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Find your next event
        </h1>
        <p className="mt-2 text-slate-500">Concerts, conferences, sports and theatre, all in one place.</p>
      </section>

      <SearchFilters value={filters} onChange={setFilters} onSearch={() => void load(filters)} onClear={clearFilters} />

      <section aria-live="polite">
        {loadState === 'loading' && <LoadingState label="Loading events…" />}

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
              <p className="text-sm text-slate-500">
                {events.length} event{events.length === 1 ? '' : 's'} found
              </p>
            </div>

            {events.length === 0 ? (
              <EmptyState icon={<CalendarSearch />} title="No events match your search">
                Try a different name, widen the dates or clear the filters.
              </EmptyState>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {events.map((event) => (
                  <EventCard key={event.id} event={event} onBook={setEventToBook} />
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {eventToBook && (
        <BookDialog event={eventToBook} onBooked={handleBooked} onClose={() => setEventToBook(null)} />
      )}
    </div>
  );
}
