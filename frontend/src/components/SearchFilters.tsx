import { Search, X } from 'lucide-react';
import type { FormEvent } from 'react';
import { CATEGORIES, type EventSearchFilters } from '../api/types';
import { CATEGORY_STYLES } from '../utils/categories';

interface SearchFiltersProps {
  value: EventSearchFilters;
  onChange: (filters: EventSearchFilters) => void;
  onSearch: () => void;
  onClear: () => void;
}

export function hasActiveFilters(filters: EventSearchFilters): boolean {
  return Object.values(filters).some((value) => value !== undefined && value !== '');
}

export function SearchFilters({ value, onChange, onSearch, onClear }: SearchFiltersProps) {
  const set = (key: keyof EventSearchFilters) => (next: string) => onChange({ ...value, [key]: next });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSearch();
  }

  return (
    <form onSubmit={handleSubmit} className="card p-4 sm:p-5" role="search">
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
            <button type="button" className="btn-ghost" onClick={onClear}>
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
          <select
            id="filter-category"
            className="input"
            value={value.category ?? ''}
            onChange={(e) => set('category')(e.target.value)}
          >
            <option value="">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_STYLES[category].label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="filter-from" className="label text-xs">
            From
          </label>
          <input
            id="filter-from"
            type="date"
            className="input"
            value={value.from ?? ''}
            onChange={(e) => set('from')(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="filter-to" className="label text-xs">
            To
          </label>
          <input
            id="filter-to"
            type="date"
            className="input"
            value={value.to ?? ''}
            onChange={(e) => set('to')(e.target.value)}
          />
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
              className="input"
              placeholder="₹0"
              value={value.minPrice ?? ''}
              onChange={(e) => set('minPrice')(e.target.value)}
            />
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
              className="input"
              placeholder="Any"
              value={value.maxPrice ?? ''}
              onChange={(e) => set('maxPrice')(e.target.value)}
            />
          </div>
        </div>
      </div>
    </form>
  );
}
