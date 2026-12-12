import { LIMITS } from './limits';

export const MIN_PASSWORD_LENGTH = LIMITS.passwordMinLength;
export const MAX_PASSWORD_BYTES = LIMITS.passwordBytes;
export const MAX_NAME_LENGTH = LIMITS.userNameLength;

export function passwordError(password: string): string | undefined {
  if (password.length < MIN_PASSWORD_LENGTH) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
    return `Password must be at most ${MAX_PASSWORD_BYTES} characters`;
  }
  return undefined;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

export function emailError(email: string): string | undefined {
  if (!email.trim()) return 'Email is required';
  if (!EMAIL_PATTERN.test(email.trim())) return 'Enter a valid email address';
  return undefined;
}

export function requiredError(value: string, label: string): string | undefined {
  return value.trim() ? undefined : `${label} is required`;
}

/** Removes undefined entries so `Object.keys(errors).length` means "has errors". */
export function compactErrors<Field extends string>(errors: FieldErrors<Field>): FieldErrors<Field> {
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as FieldErrors<Field>;
}
