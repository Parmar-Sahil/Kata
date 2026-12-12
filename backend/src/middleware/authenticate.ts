import type { RequestHandler } from 'express';
import { toPublicUser } from '../modules/auth/auth.service';
import { verifyAccessToken } from '../modules/auth/token';
import { UserModel } from '../modules/users/user.model';
import { UnauthorizedError } from '../shared/errors';

const BEARER_PREFIX = 'Bearer ';

/**
 * Requires a valid `Authorization: Bearer <jwt>` header.
 * The user is re-loaded from the database, so deleted users are rejected
 * and role changes take effect immediately (the token's role is not trusted).
 */
export const authenticate: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith(BEARER_PREFIX)) {
    throw new UnauthorizedError();
  }

  const claims = verifyAccessToken(header.slice(BEARER_PREFIX.length).trim());
  if (!claims) {
    throw new UnauthorizedError('Your session is invalid or has expired', 'INVALID_TOKEN');
  }

  const user = await UserModel.findById(claims.userId);
  if (!user) {
    throw new UnauthorizedError('Your session is invalid or has expired', 'INVALID_TOKEN');
  }

  req.user = toPublicUser(user);
  next();
};
