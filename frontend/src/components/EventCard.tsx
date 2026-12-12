import { CalendarDays, MapPin, Ticket, Users } from 'lucide-react';
import type { EventItem } from '../api/types';
import { CATEGORY_STYLES } from '../utils/categories';
import { bookingBlockReason } from '../utils/eventStatus';
import { formatEventDate, formatPrice } from '../utils/format';

const LOW_STOCK_THRESHOLD = 5;

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const style = CATEGORY_STYLES[event.category];
  const Icon = style.icon;
  const blockReason = bookingBlockReason(event);
  const lowStock = !blockReason && event.seatsAvailable <= LOW_STOCK_THRESHOLD;

  return (
    <article className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/70">
      <div className={`relative h-28 bg-gradient-to-br ${style.banner} p-4 text-white`}>
        <Icon className="absolute -right-3 -bottom-4 opacity-20" size={96} strokeWidth={1.5} />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold backdrop-blur">
          <Icon size={14} /> {style.label}
        </span>
        {lowStock && (
          <span className="absolute top-4 right-4 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-rose-600 shadow">
            Only {event.seatsAvailable} left
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg leading-snug font-bold text-slate-900">{event.name}</h3>
        <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
          <li className="flex items-center gap-2">
            <CalendarDays size={16} className="shrink-0 text-slate-400" />
            {formatEventDate(event.startsAt)}
          </li>
          <li className="flex items-center gap-2">
            <MapPin size={16} className="shrink-0 text-slate-400" />
            <span>{event.venue}</span>
          </li>
          <li className="flex items-center gap-2">
            <Users size={16} className="shrink-0 text-slate-400" />
            {event.seatsAvailable === 1 ? '1 seat left' : `${event.seatsAvailable} seats left`}
          </li>
        </ul>

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <p className="text-xs text-slate-500">per ticket</p>
            <p className="text-xl font-extrabold text-slate-900">{formatPrice(event.ticketPrice)}</p>
          </div>
          <button
            type="button"
            className={blockReason ? 'btn-secondary' : 'btn-primary'}
            disabled={blockReason !== null}
            onClick={() => onBook(event)}
            title={blockReason ?? undefined}
          >
            {blockReason ?? (
              <>
                <Ticket size={16} /> Book
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
