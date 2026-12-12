/** Limits enforced by the API, mirrored here so forms can explain them before a round trip. */
export const LIMITS = {
  eventCodeLength: 20,
  eventTextLength: 120,
  ticketPrice: 1_000_000,
  seats: 1_000_000,
  ticketsPerBooking: 10,
  userNameLength: 100,
  /** bcrypt only reads the first 72 bytes of a password. */
  passwordBytes: 72,
  passwordMinLength: 8,
} as const;
