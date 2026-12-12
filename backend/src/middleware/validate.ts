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

/** The first problem, so a client that only shows one message still shows a useful one. */
function firstMessage(error: z.ZodError, fallback: string): string {
  return error.issues[0]?.message ?? fallback;
}

/**
 * Validates and replaces req.body with the parsed (trimmed, coerced, stripped) value,
 * so controllers only ever see clean input.
 */
export function validateBody(schema: z.ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      next(new ValidationError(firstMessage(result.error, 'Request validation failed'), toFieldErrors(result.error)));
      return;
    }
    req.body = result.data;
    next();
  };
}

/**
 * Validates the query string. Express 5 makes req.query read-only,
 * so the parsed result is stored on res.locals.query for the controller.
 */
export function validateQuery(schema: z.ZodType): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      next(new ValidationError(firstMessage(result.error, 'Invalid search parameters'), toFieldErrors(result.error)));
      return;
    }
    res.locals.query = result.data;
    next();
  };
}
