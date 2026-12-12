import type { Request, RequestHandler } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { AppError } from '../shared/errors';

/** Max requests per window for each limited route. 0 switches that limit off. */
export interface RateLimits {
  login: number;
  register: number;
  booking: number;
}

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;
const ONE_MINUTE = 60 * 1000;

const passThrough: RequestHandler = (_req, _res, next) => next();

function clientIp(req: Request): string {
  // ipKeyGenerator groups IPv6 addresses by subnet, so one machine can't rotate addresses.
  return ipKeyGenerator(req.ip ?? 'unknown');
}

function limiter(
  max: number,
  windowMs: number,
  message: string,
  keyGenerator: (req: Request) => string = clientIp,
  skipSuccessfulRequests = false,
): RequestHandler {
  if (max <= 0) return passThrough;
  return rateLimit({
    windowMs,
    limit: max,
    skipSuccessfulRequests,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator,
    // Same error shape as every other API error.
    handler: (_req, _res, next) => next(new AppError(429, 'TOO_MANY_REQUESTS', message)),
  });
}

/**
 * Builds fresh limiters (each with its own in-memory store) for one app instance.
 * Login is keyed by IP and email, so guessing one account's password is slowed down
 * without locking out other people on the same network.
 */
export function createRateLimiters(limits: RateLimits) {
  return {
    login: limiter(
      limits.login,
      FIFTEEN_MINUTES,
      'Too many login attempts. Please wait a few minutes and try again.',
      (req) => `${clientIp(req)}:${String(req.body?.email ?? '').trim().toLowerCase()}`,
      // Only failed attempts count, so signing in and out normally never hits the limit.
      true,
    ),
    register: limiter(limits.register, ONE_HOUR, 'Too many sign-ups from this network. Please try again later.'),
    booking: limiter(limits.booking, ONE_MINUTE, 'Too many booking requests. Please slow down and try again.'),
  };
}
