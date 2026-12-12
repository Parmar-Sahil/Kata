import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import { isObjectIdString } from '../../shared/mongo';

// Pinned so a token signed with any other algorithm is rejected.
const ALGORITHM = 'HS256';
import { ROLES, type Role } from '../users/user.model';

export interface AccessTokenClaims {
  userId: string;
  role: Role;
}

export function signAccessToken({ userId, role }: AccessTokenClaims): string {
  return jwt.sign({ role }, env.JWT_SECRET, {
    algorithm: ALGORITHM,
    subject: userId,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

/** Returns the claims for a valid token, or null for anything invalid or expired. */
export function verifyAccessToken(token: string): AccessTokenClaims | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: [ALGORITHM] });
    if (typeof payload === 'string' || !isObjectIdString(payload.sub)) return null;
    if (!ROLES.includes(payload.role)) return null;
    return { userId: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}
