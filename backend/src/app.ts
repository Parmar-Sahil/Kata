import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { createRateLimiters, type RateLimits } from './middleware/rateLimit';
import { authRouter } from './modules/auth/auth.routes';
import { bookingsRouter } from './modules/bookings/bookings.routes';
import { eventsRouter } from './modules/events/events.routes';

export interface AppOptions {
  /** Overrides the limits from the environment (used by tests). */
  rateLimits?: Partial<RateLimits>;
}

/**
 * Builds the Express app without starting a server,
 * so tests can call it directly with Supertest.
 */
export function createApp(options: AppOptions = {}): Express {
  const app = express();
  const limiters = createRateLimiters({
    login: env.RATE_LIMIT_LOGIN,
    register: env.RATE_LIMIT_REGISTER,
    booking: env.RATE_LIMIT_BOOKING,
    ...options.rateLimits,
  });

  app.set('trust proxy', env.TRUST_PROXY);
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()) }));
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Limiters run after body parsing (login is keyed by email) and before the routes.
  app.post('/api/auth/login', limiters.login);
  app.post('/api/auth/register', limiters.register);
  app.post('/api/events/:id/book', limiters.booking);

  app.use('/api/auth', authRouter);
  app.use('/api/events', eventsRouter);
  app.use('/api/bookings', bookingsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
