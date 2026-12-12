import 'dotenv/config';
import { z } from 'zod';

/**
 * All configuration is read and validated in one place,
 * so the app fails fast at startup instead of misbehaving later.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().optional(),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('1d'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  // Proxy hops in front of the app, so req.ip is the real client (Vercel adds one).
  TRUST_PROXY: z.coerce.number().int().min(0).default(process.env.VERCEL ? 1 : 0),
  // Requests allowed per window (login: 15 min per IP + email, register: 1 h per IP,
  // booking: 1 min per IP). 0 switches a limit off.
  RATE_LIMIT_LOGIN: z.coerce.number().int().min(0).default(10),
  RATE_LIMIT_REGISTER: z.coerce.number().int().min(0).default(20),
  RATE_LIMIT_BOOKING: z.coerce.number().int().min(0).default(30),
});

export type Env = z.infer<typeof envSchema>;

export const env: Env = envSchema.parse(process.env);
