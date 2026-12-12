/** Placeholder with the same shape as an EventCard, so the grid doesn't jump when data arrives. */
export function EventCardSkeleton() {
  return (
    <div data-testid="event-skeleton" aria-hidden className="card overflow-hidden">
      <div className="h-28 animate-pulse bg-gradient-to-br from-slate-200 to-slate-100" />
      <div className="space-y-3 p-5">
        <div className="h-5 w-3/4 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-3.5 w-1/2 animate-pulse rounded bg-slate-100" />
        <div className="h-3.5 w-2/3 animate-pulse rounded bg-slate-100" />
        <div className="h-3.5 w-1/3 animate-pulse rounded bg-slate-100" />
        <div className="flex items-end justify-between pt-4">
          <div className="h-7 w-20 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-10 w-24 animate-pulse rounded-xl bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

export function EventGridSkeleton({ count = 6, label = 'Loading events…' }: { count?: number; label?: string }) {
  return (
    <div role="status" aria-label={label} className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }, (_, index) => (
        <EventCardSkeleton key={index} />
      ))}
    </div>
  );
}