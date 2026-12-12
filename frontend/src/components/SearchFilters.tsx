import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CATEGORIES, type EventSearchFilters } from '../api/types';
import { CATEGORY_STYLES } from '../utils/categories';
import { DatePicker } from './DatePicker';
import { Select, type SelectOption } from './Select';

interface SearchFiltersProps {
  value: EventSearchFilters;
  onChange: (filters: EventSearchFilters) => void;
  /** Called with the filters to search for (validated). */
  onSearch: (filters: EventSearchFilters) => void;
  onClear: () => void;
}

export function hasActiveFilters(filters: EventSearchFilters): boolean {
  return Object.values(filters).some((value) => value !== undefined && value !== '');
}

type RangeField = 'minPrice' | 'maxPrice' | 'from' | 'to';
export type FilterErrors = Partial<Record<RangeField, string>>;

const filled = (text?: string) => text !== undefined && text.trim() !== '';

const PAST_DATE_MESSAGE = 'Only upcoming events are listed. Pick today or later.';

/** Today in the user's time zone as YYYY-MM-DD, the format <input type="date"> uses. */
export function localToday(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Catches impossible ranges before they reach the API, so results aren't replaced by an error. */
export function validateFilters(filters: EventSearchFilters, today = localToday()): FilterErrors {
  const errors: FilterErrors = {};
  const min = Number(filters.minPrice);
  const max = Number(filters.maxPrice);
  if (filled(filters.minPrice) && (Number.isNaN(min) || min < 0)) errors.minPrice = "Price can't be negative";
  if (filled(filters.maxPrice) && (Number.isNaN(max) || max < 0)) errors.maxPrice = "Price can't be negative";
  if (!errors.minPrice && !errors.maxPrice && filled(filters.minPrice) && filled(filters.maxPrice) && max < min) {
    errors.maxPrice = 'Max price must be at least the min price';
  }
  // The API only ever returns upcoming events, so a past day can only give an empty list.
  if (filled(filters.from) && filters.from! < today) errors.from = PAST_DATE_MESSAGE;
  if (filled(filters.from) && filled(filters.to) && filters.to! < filters.from!) {
    errors.to = '"To" must be on or after "From"';
  } else if (!errors.from && filled(filters.to) && filters.to! < today) {
    // Shown once: if "From" is already flagged as past, that message covers both.
    errors.to = PAST_DATE_MESSAGE;
  }
  return errors;
}

function FieldMessage({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-xs font-medium text-rose-600">
      {message}
    </p>
  );
}

/** How long typing must pause before the search runs on its own. */
export const SEARCH_DEBOUNCE_MS = 400;

// Typed fields wait for a pause; pickers (category, dates) search straight away.
const TYPED_FIELDS: Array<keyof EventSearchFilters> = ['name', 'venue', 'minPrice', 'maxPrice'];

const CATEGORY_OPTIONS: SelectOption[] = [
  { value: '', label: 'All categories' },
  ...CATEGORIES.map((category) => {
    const { label, icon: Icon } = CATEGORY_STYLES[category];
    return { value: category, label, icon: <Icon size={15} aria-hidden="true" className="text-slate-400" /> };
  }),
];

export function SearchFilters({ value, onChange, onSearch, onClear }: SearchFiltersProps) {
  const [errors, setErrors] = useState<FilterErrors>({});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const today = localToday();

  useEffect(() => () => clearTimeout(timer.current), []);

  /** Validates, shows any problems next to their fields, and searches only when the filters make sense. */
  function runSearch(filters: EventSearchFilters) {
    clearTimeout(timer.current);
    const found = validateFilters(filters);
    setErrors(found);
    if (Object.keys(found).length === 0) onSearch(filters);
  }

  const set = (key: keyof EventSearchFilters) => (next: string) => {
    const updated = { ...value, [key]: next };
    onChange(updated);
    // Once a message is showing, re-check as the user fixes it.
    if (Object.keys(errors).length > 0) setErrors(validateFilters(updated));
    clearTimeout(timer.current);
    if (TYPED_FIELDS.includes(key)) {
      timer.current = setTimeout(() => runSearch(updated), SEARCH_DEBOUNCE_MS);
    } else {
      runSearch(updated);
    }
  };

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    runSearch(value);
  }

  const invalidClass = (field: RangeField) =>
    errors[field] ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100' : '';
  const a11y = (field: RangeField) =>
    errors[field] ? { 'aria-invalid': true as const, 'aria-describedby': `filter-${field}-error` } : {};

  return (
    <form onSubmit={handleSubmit} noValidate className="card p-4 sm:p-5" role="search">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor="filter-name" className="sr-only">
            Search events
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400" size={18} />
          <input
            id="filter-name"
            className="input pl-10"
            placeholder="Search by event name…"
            value={value.name ?? ''}
            onChange={(e) => set('name')(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary flex-1 sm:flex-none">
            Search
          </button>
          {hasActiveFilters(value) && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                clearTimeout(timer.current);
                setErrors({});
                onClear();
              }}
            >
              <X size={16} /> Clear
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <div className="col-span-2 md:col-span-1 lg:col-span-2">
          <label htmlFor="filter-venue" className="label text-xs">
            Venue
          </label>
          <input
            id="filter-venue"
            className="input"
            placeholder="City or venue"
            value={value.venue ?? ''}
            onChange={(e) => set('venue')(e.target.value)}
          />
        </div>
        <div className="col-span-2 md:col-span-1">
          <label htmlFor="filter-category" className="label text-xs">
            Category
          </label>
          <Select
            id="filter-category"
            value={value.category ?? ''}
            options={CATEGORY_OPTIONS}
            onChange={(next) => set('category')(next)}
          />
        </div>
        <div>
          <label htmlFor="filter-from" className="label text-xs">
            From
          </label>
          <DatePicker
            id="filter-from"
            min={today}
            value={value.from ?? ''}
            onChange={(next) => set('from')(next)}
            invalid={Boolean(errors.from)}
            describedBy={errors.from ? 'filter-from-error' : undefined}
          />
          <FieldMessage id="filter-from-error" message={errors.from} />
        </div>
        <div>
          <label htmlFor="filter-to" className="label text-xs">
            To
          </label>
          <DatePicker
            id="filter-to"
            min={value.from && value.from > today ? value.from : today}
            value={value.to ?? ''}
            onChange={(next) => set('to')(next)}
            invalid={Boolean(errors.to)}
            describedBy={errors.to ? 'filter-to-error' : undefined}
          />
          <FieldMessage id="filter-to-error" message={errors.to} />
        </div>
        <div className="col-span-2 grid grid-cols-2 gap-3 md:col-span-1 lg:col-span-1">
          <div>
            <label htmlFor="filter-min" className="label text-xs">
              Min price
            </label>
            <input
              id="filter-min"
              type="number"
              min={0}
              inputMode="decimal"
              className={`input ${invalidClass('minPrice')}`}
              placeholder="₹0"
              value={value.minPrice ?? ''}
              onChange={(e) => set('minPrice')(e.target.value)}
              {...a11y('minPrice')}
            />
            <FieldMessage id="filter-minPrice-error" message={errors.minPrice} />
          </div>
          <div>
            <label htmlFor="filter-max" className="label text-xs">
              Max price
            </label>
            <input
              id="filter-max"
              type="number"
              min={0}
              inputMode="decimal"
              className={`input ${invalidClass('maxPrice')}`}
              placeholder="Any"
              value={value.maxPrice ?? ''}
              onChange={(e) => set('maxPrice')(e.target.value)}
              {...a11y('maxPrice')}
            />
            <FieldMessage id="filter-maxPrice-error" message={errors.maxPrice} />
          </div>
        </div>
      </div>
    </form>
  );
}
