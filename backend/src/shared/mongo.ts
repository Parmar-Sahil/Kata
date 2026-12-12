import { NotFoundError } from './errors';

const DUPLICATE_KEY_ERROR_CODE = 11000;

/** True for MongoDB's "E11000 duplicate key" error (a unique index was violated). */
export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: number }).code === DUPLICATE_KEY_ERROR_CODE
  );
}

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

/** Strict check: only 24-character hex strings (mongoose's own check also accepts any 12-char string). */
export function isObjectIdString(value: unknown): value is string {
  return typeof value === 'string' && OBJECT_ID_PATTERN.test(value);
}

/** A malformed id can never match a document, so treat it as "not found" instead of a 500. */
export function assertValidId(id: string, notFound: () => NotFoundError): void {
  if (!isObjectIdString(id)) throw notFound();
}
