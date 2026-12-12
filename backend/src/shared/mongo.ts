import { isValidObjectId } from 'mongoose';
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

/** A malformed id can never match a document, so treat it as "not found" instead of a 500. */
export function assertValidId(id: string, notFound: () => NotFoundError): void {
  if (!isValidObjectId(id)) throw notFound();
}
