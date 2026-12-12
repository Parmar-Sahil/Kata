import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError, NotFoundError } from '../shared/errors';

/** Errors thrown by express.json() (body-parser) carry a `type` field. */
interface BodyParserError {
  type?: string;
  status?: number;
}

function fromBodyParser(error: unknown): AppError | null {
  const type = (error as BodyParserError | null)?.type;
  if (type === 'entity.parse.failed') {
    return new AppError(400, 'INVALID_JSON', 'Request body is not valid JSON');
  }
  if (type === 'entity.too.large') {
    return new AppError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  }
  // Other body-parser rejections (unknown encoding or charset, aborted request) are client errors too.
  const status = (error as BodyParserError | null)?.status;
  if (type && status && status >= 400 && status < 500) {
    return status === 415
      ? new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Request body encoding is not supported')
      : new AppError(status, 'BAD_REQUEST', 'Request body could not be read');
  }
  return null;
}

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new NotFoundError(`No route for ${req.method} ${req.path}`, 'ROUTE_NOT_FOUND'));
};

/**
 * Single place that maps errors to HTTP responses.
 * Shape is always: { error: { code, message, details? } }
 * Unexpected errors are logged but never leaked to the client.
 */
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const known = error instanceof AppError ? error : fromBodyParser(error);

  if (known) {
    res.status(known.status).json({
      error: { code: known.code, message: known.message, details: known.details },
    });
    return;
  }

  console.error(error);
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
  });
};
