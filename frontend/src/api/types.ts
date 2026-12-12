export type Role = 'USER' | 'ADMIN';

export const CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface EventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  /** ISO date string */
  startsAt: string;
  /** In rupees */
  ticketPrice: number;
  seatsAvailable: number;
}

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface Booking {
  id: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: Pick<EventItem, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'> | null;
  canCancel: boolean;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: Category | '';
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}

export type EventInput = Omit<EventItem, 'id'>;
