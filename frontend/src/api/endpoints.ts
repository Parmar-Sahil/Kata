import { apiRequest } from './client';
import type { Booking, EventInput, EventItem, EventSearchFilters, User } from './types';

export const authApi = {
  register: (input: { name: string; email: string; password: string }) =>
    apiRequest<{ user: User }>('/auth/register', { method: 'POST', body: input }),
  login: (input: { email: string; password: string }) =>
    apiRequest<{ token: string; user: User }>('/auth/login', { method: 'POST', body: input }),
  me: () => apiRequest<{ user: User }>('/auth/me'),
};

/**
 * Date filters come from <input type="date"> (YYYY-MM-DD, the user's local day).
 * "from" means the start of that day and "to" the end of it, sent as full ISO dates.
 */
function dayBoundary(day: string, edge: 'start' | 'end'): string {
  const time = edge === 'start' ? 'T00:00:00' : 'T23:59:59.999';
  return new Date(`${day}${time}`).toISOString();
}

export function toQueryString(filters: EventSearchFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === '') continue;
    if (key === 'from') params.set(key, dayBoundary(value, 'start'));
    else if (key === 'to') params.set(key, dayBoundary(value, 'end'));
    else params.set(key, value.trim());
  }
  return params.toString();
}

export const eventsApi = {
  listUpcoming: () => apiRequest<{ events: EventItem[] }>('/events'),
  search: (filters: EventSearchFilters) =>
    apiRequest<{ events: EventItem[] }>(`/events/search?${toQueryString(filters)}`),
  create: (input: EventInput) =>
    apiRequest<{ event: EventItem }>('/events', { method: 'POST', body: input }),
  update: (id: string, input: Partial<EventInput>) =>
    apiRequest<{ event: EventItem }>(`/events/${id}`, { method: 'PUT', body: input }),
  remove: (id: string) => apiRequest<void>(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: string, seats: number) =>
    apiRequest<{ event: EventItem }>(`/events/${id}/add-seats`, { method: 'POST', body: { seats } }),
  book: (id: string, tickets: number) =>
    apiRequest<{ booking: Booking }>(`/events/${id}/book`, { method: 'POST', body: { tickets } }),
};

export const bookingsApi = {
  mine: () => apiRequest<{ bookings: Booking[] }>('/bookings/me'),
  cancel: (id: string) =>
    apiRequest<{ booking: Booking }>(`/bookings/${id}/cancel`, { method: 'POST' }),
};
