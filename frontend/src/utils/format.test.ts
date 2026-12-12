import { describe, expect, it } from 'vitest';
import { formatEventDate, formatPrice, toDateTimeLocalValue } from './format';

describe('formatPrice', () => {
  it('formats rupees in the Indian style', () => {
    expect(formatPrice(1499.5)).toBe('₹1,499.50');
    expect(formatPrice(250000)).toBe('₹2,50,000');
  });

  it('shows free events as Free', () => {
    expect(formatPrice(0)).toBe('Free');
  });
});

describe('formatEventDate', () => {
  it('shows weekday, date and time in the given time zone', () => {
    expect(formatEventDate('2027-01-20T13:30:00.000Z', 'Asia/Kolkata')).toBe(
      'Wed, 20 Jan 2027 · 7:00 pm',
    );
  });
});

describe('toDateTimeLocalValue', () => {
  it('converts an ISO date into a datetime-local input value in local time', () => {
    const iso = new Date(2027, 0, 20, 19, 5).toISOString();

    expect(toDateTimeLocalValue(iso)).toBe('2027-01-20T19:05');
  });
});
