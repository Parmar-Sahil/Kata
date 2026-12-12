import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { ValidationError } from '../shared/errors';

export interface FieldError {
  field: string;
  message: string;
}

export function toFieldErrors(error: z.ZodError): FieldError[] {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}

/**
 * Validates and replaces req.body with the parsed (trimmed, coerced, stripped) value,
 * so controllers only ever see clean input.
 */
export function validateBody(schema: z.ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      next(new ValidationError('Request validation failed', toFieldErrors(result.error)));
      return;
    }
    req.body = result.data;
    next();
  };
}
