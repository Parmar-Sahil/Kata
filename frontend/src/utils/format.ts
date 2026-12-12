const wholeRupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const rupeesWithPaise = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
});

export function formatPrice(amount: number): string {
  if (amount === 0) return 'Free';
  const hasPaise = Math.round(amount * 100) % 100 !== 0;
  return (hasPaise ? rupeesWithPaise : wholeRupees).format(amount);
}

/** e.g. "Wed, 20 Jan 2027 · 7:00 pm" */
export function formatEventDate(iso: string, timeZone?: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone,
  }).formatToParts(new Date(iso));

  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '';

  const date = `${part('weekday')}, ${part('day')} ${part('month')} ${part('year')}`;
  const time = `${part('hour')}:${part('minute')} ${part('dayPeriod').toLowerCase()}`;
  return `${date} · ${time}`;
}

/** ISO string -> value for <input type="datetime-local"> in the user's local time. */
export function toDateTimeLocalValue(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "1 seat", "1,500 seats" (Indian digit grouping, like prices). */
export function seatCount(seats: number): string {
  return `${seats.toLocaleString('en-IN')} ${seats === 1 ? 'seat' : 'seats'}`;
}

/** Today in the user's time zone as YYYY-MM-DD (the date pickers' value format). */
export function localToday(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
