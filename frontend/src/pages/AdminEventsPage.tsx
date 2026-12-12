import { CalendarPlus, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import { eventsApi } from '../api/endpoints';
import { seatCount } from '../utils/format';
import type { EventInput, EventItem } from '../api/types';
import { AddSeatsDialog } from '../components/AddSeatsDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EventFormDialog } from '../components/EventFormDialog';
import { EmptyState, ErrorAlert, LoadingState } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { CATEGORY_STYLES } from '../utils/categories';
import { formatEventDate, formatPrice } from '../utils/format';

type Dialog =
  | { kind: 'create' }
  | { kind: 'edit'; event: EventItem }
  | { kind: 'delete'; event: EventItem }
  | { kind: 'seats'; event: EventItem }
  | null;

const byStartDate = (a: EventItem, b: EventItem) => a.startsAt.localeCompare(b.startsAt);

export default function AdminEventsPage() {
  const { showToast } = useToast();
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    eventsApi
      .listUpcoming()
      .then(({ events: all }) => setEvents(all))
      .catch(() => setLoadError('Could not load events. Please refresh the page.'));
  }, []);

  const replaceEvent = (updated: EventItem) =>
    setEvents((current) => current!.map((e) => (e.id === updated.id ? updated : e)).sort(byStartDate));

  async function createEvent(input: EventInput) {
    const { event } = await eventsApi.create(input);
    setEvents((current) => [...(current ?? []), event].sort(byStartDate));
    setDialog(null);
    showToast(`Created ${event.name}`);
  }

  async function updateEvent(id: string, input: Partial<EventInput>) {
    const { event } = await eventsApi.update(id, input);
    replaceEvent(event);
    setDialog(null);
    showToast(`Saved ${event.name}`);
  }

  async function addSeats(id: string, seats: number) {
    const { event } = await eventsApi.addSeats(id, seats);
    replaceEvent(event);
    setDialog(null);
    showToast(`Added ${seatCount(seats)} to ${event.name}`);
  }

  async function deleteEvent(event: EventItem) {
    setDeleting(true);
    setDeleteError(null);
    try {
      await eventsApi.remove(event.id);
      setEvents((current) => current!.filter((e) => e.id !== event.id));
      setDialog(null);
      showToast(`Deleted ${event.name}`);
    } catch (error) {
      setDeleteError(error instanceof ApiError ? error.message : 'Could not delete the event.');
    } finally {
      setDeleting(false);
    }
  }

  const closeDialog = () => {
    setDialog(null);
    setDeleteError(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-brand-600">Admin</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Manage events</h1>
          <p className="mt-1 text-slate-500">Create, edit and delete upcoming events, and add seats.</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setDialog({ kind: 'create' })}>
          <Plus size={16} /> New event
        </button>
      </div>

      {loadError && <ErrorAlert message={loadError} />}
      {!events && !loadError && <LoadingState label="Loading events…" />}

      {events?.length === 0 && (
        <EmptyState icon={<CalendarPlus />} title="No upcoming events">
          Create the first one with the New event button.
        </EmptyState>
      )}

      {events && events.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Starts</th>
                <th className="px-4 py-3 text-right">Price</th>
                <th className="px-4 py-3 text-right">Seats</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <AnimatePresence initial={false}>
                {events.map((event) => (
                  <motion.tr
                    key={event.id}
                    layout="position"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.25 } }}
                    exit={{ opacity: 0, x: -24, transition: { duration: 0.2 } }}
                    className="transition-colors hover:bg-slate-50/60"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{event.code}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{event.name}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${CATEGORY_STYLES[event.category].pill}`}
                      >
                        {CATEGORY_STYLES[event.category].label}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">{formatEventDate(event.startsAt)}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatPrice(event.ticketPrice)}</td>
                    <td
                      className={`px-4 py-3 text-right font-semibold ${event.seatsAvailable === 0 ? 'text-rose-600' : ''}`}
                    >
                      {event.seatsAvailable}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          className="btn-ghost px-2.5 py-1.5"
                          onClick={() => setDialog({ kind: 'seats', event })}
                          aria-label={`Add seats to ${event.name}`}
                          title="Add seats"
                        >
                          <Users size={16} />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost px-2.5 py-1.5"
                          onClick={() => setDialog({ kind: 'edit', event })}
                          aria-label={`Edit ${event.name}`}
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="btn-ghost px-2.5 py-1.5 text-rose-600 hover:bg-rose-50"
                          onClick={() => setDialog({ kind: 'delete', event })}
                          aria-label={`Delete ${event.name}`}
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}

      <AnimatePresence>
        {dialog?.kind === 'create' && <EventFormDialog key="create" onSubmit={(input) => createEvent(input as EventInput)} onClose={closeDialog} />}
        {dialog?.kind === 'edit' && (
          <EventFormDialog
            key={`edit-${dialog.event.id}`}
            event={dialog.event}
            onSubmit={(input) => updateEvent(dialog.event.id, input)}
            onClose={closeDialog}
          />
        )}
        {dialog?.kind === 'seats' && (
          <AddSeatsDialog key={`seats-${dialog.event.id}`} event={dialog.event} onSubmit={(seats) => addSeats(dialog.event.id, seats)} onClose={closeDialog} />
        )}
        {dialog?.kind === 'delete' && (
          <ConfirmDialog
            key={`delete-${dialog.event.id}`}
            title="Delete this event?"
            confirmLabel="Yes, delete"
            busy={deleting}
            error={deleteError}
            onConfirm={() => void deleteEvent(dialog.event)}
            onClose={closeDialog}
          >
            <strong>{dialog.event.name}</strong> ({dialog.event.code}) will be removed. Events with confirmed bookings
            cannot be deleted.
          </ConfirmDialog>
        )}
      </AnimatePresence>
    </div>
  );
}