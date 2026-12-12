import { z } from 'zod';

export const MIN_PASSWORD_LENGTH = 8;
/** bcrypt ignores everything after 72 bytes, so longer passwords would be silently weakened. */
export const MAX_PASSWORD_BYTES = 72;

const emailField = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Enter a valid email address' }));

// Unknown keys (like "role") are stripped, so clients can never choose their own role.
export const registerSchema = z.object({
  name: z.string({ error: 'Name is required' }).trim().min(1, 'Name is required').max(100),
  email: emailField,
  password: z
    .string({ error: 'Password is required' })
    .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
    .refine((password) => Buffer.byteLength(password, 'utf8') <= MAX_PASSWORD_BYTES, `Password must be at most ${MAX_PASSWORD_BYTES} characters`),
});

export type RegisterBody = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailField,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});

export type LoginBody = z.infer<typeof loginSchema>;
