import type { PublicUser } from '../modules/auth/auth.service';

declare global {
  namespace Express {
    interface Request {
      /** Set by the authenticate middleware for logged-in requests. */
      user?: PublicUser;
    }
  }
}

export {};
